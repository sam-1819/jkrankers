import { Router } from "express";
import { randomInt } from "crypto";
import { z } from "zod";
import { prisma } from "@jkrankers/db";
import { AuthedRequest, requireAuth, requirePermission } from "../lib/auth";
import { requireClassAccess } from "../lib/classAccess";
import { HttpError } from "../lib/errors";

export const schedulesRouter = Router();
schedulesRouter.use(requireAuth);

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^\d{2}:\d{2}$/;
const validDateSchema = z.string().refine((value) => {
  if (!datePattern.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00+05:30`);
  return Number.isFinite(parsed.getTime()) && new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(parsed) === value;
}, "Date must be a valid YYYY-MM-DD date.");
const validTimeSchema = z.string().regex(timePattern, "Time must use HH:mm.");
const optionalTimeSchema = z.string().regex(/^$|^\d{2}:\d{2}$/, "Time must use HH:mm.").optional();

function formatIndiaDate(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(date);
}

function formatIndiaTime(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function parseIndiaDateTime(date: string, time: string): Date {
  if (!datePattern.test(date) || !timePattern.test(time)) {
    throw new Error("Schedule dates must use YYYY-MM-DD and times must use HH:mm.");
  }
  const parsed = new Date(`${date}T${time}:00+05:30`);
  if (
    !Number.isFinite(parsed.getTime()) ||
    formatIndiaDate(parsed) !== date ||
    formatIndiaTime(parsed) !== time
  ) {
    throw new HttpError(400, "Schedule date or time is invalid.");
  }
  return parsed;
}

function parseOptionalIndiaDateTime(date: string, time: string): Date | null {
  return time ? parseIndiaDateTime(date, time) : null;
}

function serializeSchedule<T extends {
  date: Date;
  startTime: Date;
  endTime: Date;
  actualStartTime?: Date | null;
  actualEndTime?: Date | null;
}>(schedule: T) {
  return {
    ...schedule,
    date: formatIndiaDate(schedule.date),
    startTime: formatIndiaTime(schedule.startTime),
    endTime: formatIndiaTime(schedule.endTime),
    actualStartTime: schedule.actualStartTime ? formatIndiaTime(schedule.actualStartTime) : "",
    actualEndTime: schedule.actualEndTime ? formatIndiaTime(schedule.actualEndTime) : "",
  };
}

async function generateUnique4DigitCode(): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const code = String(randomInt(1000, 10000));
    const existing = await prisma.schedule.findUnique({ where: { scheduleCode: code } });
    if (!existing) return code;
  }
  throw new Error("Could not generate unique 4-digit schedule code");
}

schedulesRouter.get("/studios", requirePermission("schedules:manage"), async (_req, res) => {
  const studios = await prisma.studio.findMany({
    select: {
      id: true,
      name: true,
      code: true,
      location: true,
      isActive: true,
      _count: { select: { schedules: true } },
    },
    orderBy: { name: "asc" },
  });
  res.json(studios);
});

schedulesRouter.post("/studios", requirePermission("schedules:manage"), async (req, res) => {
  const parsed = z
    .object({
      name: z.string().min(2),
      code: z.string().min(2),
      location: z.string().optional(),
      obsHost: z.string().optional(),
      maxhubIp: z.string().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const studio = await prisma.studio.create({ data: parsed.data });
  res.status(201).json(studio);
});

schedulesRouter.get("/", requirePermission("schedules:manage"), async (req, res) => {
  const batchId = req.query.batchId ? String(req.query.batchId) : undefined;
  const facultyId = req.query.facultyId ? String(req.query.facultyId) : undefined;
  const parsedStatus = z.enum(["SCHEDULED", "LIVE", "COMPLETED", "CANCELLED"]).optional().safeParse(
    req.query.status ? String(req.query.status) : undefined
  );
  if (!parsedStatus.success) {
    res.status(400).json({ error: "Invalid schedule status." });
    return;
  }
  const status = parsedStatus.data;

  const schedules = await prisma.schedule.findMany({
    where: {
      ...(batchId ? { batchId } : {}),
      ...(facultyId ? { facultyId } : {}),
      ...(status ? { status } : {}),
    },
    include: {
      course: { select: { id: true, title: true } },
      batch: { select: { id: true, name: true, code: true } },
      subject: { select: { id: true, name: true } },
      faculty: { include: { user: { select: { id: true, name: true, avatarUrl: true } } } },
      studio: { select: { id: true, name: true, code: true } },
      channel: { select: { id: true, name: true, playbackUrl: true } },
      classSession: { select: { id: true, liveStatus: true, recordingStatus: true } },
    },
    orderBy: { startTime: "desc" },
  });
  res.json(schedules.map(serializeSchedule));
});

schedulesRouter.get("/by-code/:code", requirePermission("classes:manage"), async (req: AuthedRequest, res) => {
  const schedule = await prisma.schedule.findUnique({
    where: { scheduleCode: String(req.params.code) },
    include: {
      course: { select: { id: true, title: true } },
      batch: { select: { id: true, name: true, code: true } },
      subject: { select: { id: true, name: true } },
      faculty: { include: { user: { select: { id: true, name: true, email: true } } } },
      studio: { select: { id: true, name: true, code: true } },
      channel: {
        select: {
          id: true,
          name: true,
          ingestUrl: true,
          streamKey: true,
          playbackUrl: true,
          isActive: true,
        },
      },
      classSession: {
        include: {
          slides: { orderBy: { slideNumber: "asc" } },
          doubts: {
            include: {
              student: { include: { user: { select: { name: true } } } },
              slide: { select: { slideNumber: true } },
            },
            orderBy: { createdAt: "desc" },
          },
          polls: {
            include: {
              options: {
                orderBy: { sortOrder: "asc" },
                include: { _count: { select: { responses: true } } },
              },
            },
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
  });

  if (!schedule) {
    res.status(404).json({ error: "No schedule found for this 4-digit code" });
    return;
  }
  if (!schedule.classSession) {
    res.status(404).json({ error: "No class session is linked to this schedule." });
    return;
  }
  await requireClassAccess(req.auth!, schedule.classSession.id);
  res.json({
    ...serializeSchedule(schedule),
    channel: schedule.channel,
    classSession: {
      ...schedule.classSession,
      polls: schedule.classSession.polls.map((poll) => ({
        ...poll,
        isActive: poll.status === "LIVE",
      })),
    },
  });
});

schedulesRouter.post("/", requirePermission("schedules:manage"), async (req, res) => {
  const parsed = z
    .object({
      courseId: z.string().optional(),
      batchId: z.string(),
      facultyId: z.string(),
      subjectId: z.string(),
      studioId: z.string(),
      channelId: z.string().optional(),
      topic: z.string().min(2),
      date: validDateSchema,
      startTime: validTimeSchema,
      endTime: validTimeSchema,
      actualStartTime: optionalTimeSchema,
      actualEndTime: optionalTimeSchema,
      livePlatform: z.string().optional(),
      liveUrl: z.string().optional(),
      thumbnailUrl: z.string().optional(),
      boardType: z.string().optional(),
      enableChat: z.boolean().optional(),
      enableDoubt: z.boolean().optional(),
      dppTitle: z.string().optional(),
      dppUrl: z.string().optional(),
      notesTitle: z.string().optional(),
      notesUrl: z.string().optional(),
      testTitle: z.string().optional(),
      testUrl: z.string().optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const [batch, subjectAssignment] = await Promise.all([
    prisma.batch.findUnique({ where: { id: parsed.data.batchId }, select: { courseId: true } }),
    prisma.batchSubject.findUnique({
      where: {
        batchId_subjectId: {
          batchId: parsed.data.batchId,
          subjectId: parsed.data.subjectId,
        },
      },
      select: { facultyId: true },
    }),
  ]);
  if (!batch) {
    res.status(404).json({ error: "Batch not found." });
    return;
  }
  if (parsed.data.courseId && parsed.data.courseId !== batch.courseId) {
    res.status(400).json({ error: "The selected course does not belong to this batch." });
    return;
  }
  if (!subjectAssignment || (subjectAssignment.facultyId && subjectAssignment.facultyId !== parsed.data.facultyId)) {
    res.status(400).json({ error: "Choose a subject and faculty assigned to this batch." });
    return;
  }

  const date = parsed.data.date;
  const startTime = parseIndiaDateTime(date, parsed.data.startTime);
  const endTime = parseIndiaDateTime(date, parsed.data.endTime);
  if (endTime <= startTime) {
    res.status(400).json({ error: "End time must be after start time." });
    return;
  }

  const scheduleCode = await generateUnique4DigitCode();

  const schedule = await prisma.schedule.create({
    data: {
      scheduleCode,
      courseId: parsed.data.courseId || batch.courseId,
      batchId: parsed.data.batchId,
      facultyId: parsed.data.facultyId,
      subjectId: parsed.data.subjectId,
      studioId: parsed.data.studioId,
      channelId: parsed.data.channelId || null,
      topic: parsed.data.topic,
      date: parseIndiaDateTime(date, "00:00"),
      startTime,
      endTime,
      actualStartTime: parseOptionalIndiaDateTime(date, parsed.data.actualStartTime || ""),
      actualEndTime: parseOptionalIndiaDateTime(date, parsed.data.actualEndTime || ""),
      livePlatform: parsed.data.livePlatform || "AWS",
      liveUrl: parsed.data.liveUrl || null,
      thumbnailUrl: parsed.data.thumbnailUrl || null,
      boardType: parsed.data.boardType || "Note 3",
      enableChat: parsed.data.enableChat ?? true,
      enableDoubt: parsed.data.enableDoubt ?? true,
      dppTitle: parsed.data.dppTitle || null,
      dppUrl: parsed.data.dppUrl || null,
      notesTitle: parsed.data.notesTitle || null,
      notesUrl: parsed.data.notesUrl || null,
      testTitle: parsed.data.testTitle || null,
      testUrl: parsed.data.testUrl || null,
      classSession: {
        create: {
          liveStatus: "NOT_STARTED",
          recordingStatus: "NONE",
        },
      },
    },
    include: {
      classSession: true,
      course: { select: { id: true, title: true } },
      batch: { select: { id: true, name: true, code: true } },
      subject: { select: { id: true, name: true } },
      faculty: { include: { user: { select: { id: true, name: true, avatarUrl: true } } } },
      studio: { select: { id: true, name: true, code: true } },
    },
  });

  res.status(201).json(serializeSchedule(schedule));
});

schedulesRouter.patch("/:id", requirePermission("schedules:manage"), async (req, res) => {
  const parsed = z
    .object({
      batchId: z.string().optional(),
      courseId: z.string().optional(),
      facultyId: z.string().optional(),
      subjectId: z.string().optional(),
      studioId: z.string().optional(),
      channelId: z.string().nullable().optional(),
      topic: z.string().min(2).optional(),
      date: validDateSchema.optional(),
      startTime: validTimeSchema.optional(),
      endTime: validTimeSchema.optional(),
      actualStartTime: optionalTimeSchema,
      actualEndTime: optionalTimeSchema,
      livePlatform: z.string().optional(),
      liveUrl: z.string().optional(),
      thumbnailUrl: z.string().optional(),
      boardType: z.string().optional(),
      enableChat: z.boolean().optional(),
      enableDoubt: z.boolean().optional(),
      dppTitle: z.string().optional(),
      dppUrl: z.string().optional(),
      notesTitle: z.string().optional(),
      notesUrl: z.string().optional(),
      testTitle: z.string().optional(),
      testUrl: z.string().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const schedule = await prisma.schedule.findUnique({ where: { id: String(req.params.id) } });
  if (!schedule) {
    res.status(404).json({ error: "Schedule not found." });
    return;
  }

  const dateChanged = Boolean(parsed.data.date);
  const date = parsed.data.date || formatIndiaDate(schedule.date);
  const startTime = parseIndiaDateTime(date, parsed.data.startTime || formatIndiaTime(schedule.startTime));
  const endTime = parseIndiaDateTime(date, parsed.data.endTime || formatIndiaTime(schedule.endTime));
  if (endTime <= startTime) {
    res.status(400).json({ error: "End time must be after start time." });
    return;
  }
  const actualStartTime =
    parsed.data.actualStartTime !== undefined
      ? parseOptionalIndiaDateTime(date, parsed.data.actualStartTime)
      : dateChanged && schedule.actualStartTime
        ? parseIndiaDateTime(date, formatIndiaTime(schedule.actualStartTime))
        : undefined;
  const actualEndTime =
    parsed.data.actualEndTime !== undefined
      ? parseOptionalIndiaDateTime(date, parsed.data.actualEndTime)
      : dateChanged && schedule.actualEndTime
        ? parseIndiaDateTime(date, formatIndiaTime(schedule.actualEndTime))
        : undefined;

  const updated = await prisma.schedule.update({
    where: { id: schedule.id },
    data: {
      ...(parsed.data.batchId ? { batchId: parsed.data.batchId } : {}),
      ...(parsed.data.courseId ? { courseId: parsed.data.courseId } : {}),
      ...(parsed.data.facultyId ? { facultyId: parsed.data.facultyId } : {}),
      ...(parsed.data.subjectId ? { subjectId: parsed.data.subjectId } : {}),
      ...(parsed.data.studioId ? { studioId: parsed.data.studioId } : {}),
      ...(parsed.data.channelId !== undefined ? { channelId: parsed.data.channelId } : {}),
      ...(parsed.data.topic !== undefined ? { topic: parsed.data.topic } : {}),
      ...(dateChanged ? { date: parseIndiaDateTime(date, "00:00") } : {}),
      ...(dateChanged || parsed.data.startTime ? { startTime } : {}),
      ...(dateChanged || parsed.data.endTime ? { endTime } : {}),
      ...(actualStartTime !== undefined ? { actualStartTime } : {}),
      ...(actualEndTime !== undefined ? { actualEndTime } : {}),
      ...(parsed.data.livePlatform !== undefined ? { livePlatform: parsed.data.livePlatform } : {}),
      ...(parsed.data.liveUrl !== undefined ? { liveUrl: parsed.data.liveUrl || null } : {}),
      ...(parsed.data.thumbnailUrl !== undefined ? { thumbnailUrl: parsed.data.thumbnailUrl || null } : {}),
      ...(parsed.data.boardType !== undefined ? { boardType: parsed.data.boardType } : {}),
      ...(parsed.data.enableChat !== undefined ? { enableChat: parsed.data.enableChat } : {}),
      ...(parsed.data.enableDoubt !== undefined ? { enableDoubt: parsed.data.enableDoubt } : {}),
      ...(parsed.data.dppTitle !== undefined ? { dppTitle: parsed.data.dppTitle || null } : {}),
      ...(parsed.data.dppUrl !== undefined ? { dppUrl: parsed.data.dppUrl || null } : {}),
      ...(parsed.data.notesTitle !== undefined ? { notesTitle: parsed.data.notesTitle || null } : {}),
      ...(parsed.data.notesUrl !== undefined ? { notesUrl: parsed.data.notesUrl || null } : {}),
      ...(parsed.data.testTitle !== undefined ? { testTitle: parsed.data.testTitle || null } : {}),
      ...(parsed.data.testUrl !== undefined ? { testUrl: parsed.data.testUrl || null } : {}),
    },
    include: {
      classSession: true,
      course: { select: { id: true, title: true } },
      batch: { select: { id: true, name: true, code: true } },
      subject: { select: { id: true, name: true } },
      faculty: { include: { user: { select: { id: true, name: true, avatarUrl: true } } } },
      studio: { select: { id: true, name: true, code: true } },
    },
  });
  res.json(serializeSchedule(updated));
});

schedulesRouter.delete("/:id", requirePermission("schedules:manage"), async (req, res) => {
  const deleted = await prisma.schedule.deleteMany({ where: { id: String(req.params.id) } });
  if (!deleted.count) {
    res.status(404).json({ error: "Schedule not found." });
    return;
  }
  res.json({ ok: true });
});

schedulesRouter.get("/:id/controls", requirePermission("schedules:manage"), async (req, res) => {
  const schedule = await prisma.schedule.findUnique({
    where: { id: String(req.params.id) },
    include: {
      classSession: {
        include: {
          blockedUsers: { include: { user: { select: { name: true, mobile: true } } } },
          chatMessages: {
            include: { sender: { select: { mobile: true } } },
            orderBy: { createdAt: "desc" },
            take: 100,
          },
          doubts: {
            include: { student: { include: { user: { select: { name: true } } } } },
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
  });
  if (!schedule?.classSession) {
    res.status(404).json({ error: "Schedule or class session not found." });
    return;
  }

  res.json({
    blockedUsers: schedule.classSession.blockedUsers.map(({ user }) => user),
    chatMessages: schedule.classSession.chatMessages.map((message) => ({
      id: message.id,
      senderName: message.senderName,
      mobile: message.sender?.mobile || "",
      message: message.message,
      time: formatIndiaTime(message.createdAt),
    })),
    comments: schedule.classSession.doubts.map((doubt) => ({
      id: doubt.id,
      author: doubt.student.user.name,
      text: doubt.question,
      reply: doubt.resolutionNote || undefined,
      resolved: doubt.status === "RESOLVED",
      time: formatIndiaTime(doubt.createdAt),
    })),
  });
});

schedulesRouter.post("/:id/chat/block", requirePermission("schedules:manage"), async (req, res) => {
  const parsed = z.object({ name: z.string().optional(), mobile: z.string().min(6).max(18) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const schedule = await prisma.schedule.findUnique({
    where: { id: String(req.params.id) },
    select: { classSession: { select: { id: true } } },
  });
  if (!schedule?.classSession) {
    res.status(404).json({ error: "Schedule or class session not found." });
    return;
  }
  const user = await prisma.user.findUnique({
    where: { mobile: parsed.data.mobile },
    select: { id: true, name: true, role: { select: { code: true } } },
  });
  if (!user || user.role.code !== "STUDENT") {
    res.status(404).json({ error: "Student account not found." });
    return;
  }

  const where = { classId_userId: { classId: schedule.classSession.id, userId: user.id } };
  const blocked = await prisma.chatBlock.findUnique({ where });
  if (blocked) {
    await prisma.chatBlock.delete({ where });
  } else {
    await prisma.chatBlock.create({ data: { classId: schedule.classSession.id, userId: user.id } });
  }

  res.json(await getScheduleControlPayload(String(req.params.id)));
});

schedulesRouter.delete("/:id/chat/:messageId", requirePermission("schedules:manage"), async (req, res) => {
  const schedule = await prisma.schedule.findUnique({
    where: { id: String(req.params.id) },
    select: { classSession: { select: { id: true } } },
  });
  if (!schedule?.classSession) {
    res.status(404).json({ error: "Schedule or class session not found." });
    return;
  }
  const deleted = await prisma.chatMessage.deleteMany({
    where: { id: String(req.params.messageId), classId: schedule.classSession.id },
  });
  if (!deleted.count) {
    res.status(404).json({ error: "Chat message not found." });
    return;
  }
  res.json(await getScheduleControlPayload(String(req.params.id)));
});

schedulesRouter.post("/:id/comments", requirePermission("doubts:moderate"), async (req, res) => {
  const parsed = z
    .object({
      commentId: z.string().min(1),
      reply: z.string().trim().max(1000).optional(),
      resolved: z.boolean().optional(),
    })
    .refine((value) => value.reply !== undefined || value.resolved !== undefined)
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const schedule = await prisma.schedule.findUnique({
    where: { id: String(req.params.id) },
    select: { classSession: { select: { id: true } } },
  });
  if (!schedule?.classSession) {
    res.status(404).json({ error: "Schedule or class session not found." });
    return;
  }

  const updated = await prisma.doubt.updateMany({
    where: { id: parsed.data.commentId, classId: schedule.classSession.id },
    data: {
      ...(parsed.data.reply !== undefined ? { resolutionNote: parsed.data.reply } : {}),
      ...(parsed.data.resolved !== undefined
        ? { status: parsed.data.resolved ? "RESOLVED" : "PENDING", resolvedAt: parsed.data.resolved ? new Date() : null }
        : {}),
    },
  });
  if (!updated.count) {
    res.status(404).json({ error: "Class comment not found." });
    return;
  }
  res.json(await getScheduleControlPayload(String(req.params.id)));
});

schedulesRouter.delete("/:id/comments/:commentId", requirePermission("doubts:moderate"), async (req, res) => {
  const schedule = await prisma.schedule.findUnique({
    where: { id: String(req.params.id) },
    select: { classSession: { select: { id: true } } },
  });
  if (!schedule?.classSession) {
    res.status(404).json({ error: "Schedule or class session not found." });
    return;
  }
  const deleted = await prisma.doubt.deleteMany({
    where: { id: String(req.params.commentId), classId: schedule.classSession.id },
  });
  if (!deleted.count) {
    res.status(404).json({ error: "Class comment not found." });
    return;
  }
  res.json(await getScheduleControlPayload(String(req.params.id)));
});

async function getScheduleControlPayload(scheduleId: string) {
  const session = await prisma.classSession.findFirst({
    where: { schedule: { id: scheduleId } },
    include: {
      blockedUsers: { include: { user: { select: { name: true, mobile: true } } } },
      chatMessages: {
        include: { sender: { select: { mobile: true } } },
        orderBy: { createdAt: "desc" },
        take: 100,
      },
      doubts: {
        include: { student: { include: { user: { select: { name: true } } } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!session) throw new Error("Schedule or class session not found.");

  return {
    blockedUsers: session.blockedUsers.map(({ user }) => user),
    chatMessages: session.chatMessages.map((message) => ({
      id: message.id,
      senderName: message.senderName,
      mobile: message.sender?.mobile || "",
      message: message.message,
      time: formatIndiaTime(message.createdAt),
    })),
    comments: session.doubts.map((doubt) => ({
      id: doubt.id,
      author: doubt.student.user.name,
      text: doubt.question,
      reply: doubt.resolutionNote || undefined,
      resolved: doubt.status === "RESOLVED",
      time: formatIndiaTime(doubt.createdAt),
    })),
  };
}
