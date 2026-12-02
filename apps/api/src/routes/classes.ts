import { Router } from "express";
import { z } from "zod";
import { prisma } from "@jkrankers/db";
import { WS_EVENTS } from "@jkrankers/shared";
import { AuthedRequest, requireAuth } from "../lib/auth";
import { emitToClass } from "../lib/realtime";
import { createPresignedUploadUrl } from "../lib/s3";

export const classesRouter = Router();
classesRouter.use(requireAuth);

// Full Class Management detail
classesRouter.get("/:classId", async (req, res) => {
  const classId = String(req.params.classId);
  const session = await prisma.classSession.findUnique({
    where: { id: classId },
    include: {
      schedule: {
        include: {
          course: true,
          batch: true,
          subject: true,
          faculty: { include: { user: { select: { id: true, name: true, email: true, mobile: true } } } },
          studio: true,
          channel: true,
        },
      },
      slides: { orderBy: { slideNumber: "asc" } },
      doubts: {
        include: {
          student: { include: { user: { select: { id: true, name: true, mobile: true } } } },
          slide: { select: { id: true, slideNumber: true, thumbnailUrl: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      polls: {
        include: {
          options: { orderBy: { sortOrder: "asc" }, include: { _count: { select: { responses: true } } } },
          _count: { select: { responses: true } },
        },
        orderBy: { createdAt: "desc" },
      },
      attendances: {
        include: { student: { include: { user: { select: { id: true, name: true, mobile: true } } } } },
      },
      secureVideos: true,
      chatMessages: { orderBy: { createdAt: "asc" }, take: 100 },
      ratings: true,
    },
  });

  if (!session) {
    res.status(404).json({ error: "Class session not found" });
    return;
  }
  res.json(session);
});

// Start / End / Update Class Live Status
classesRouter.patch("/:classId/status", async (req, res) => {
  const parsed = z
    .object({
      liveStatus: z.enum(["NOT_STARTED", "LIVE", "PAUSED", "ENDED"]),
      recordingStatus: z.enum(["NONE", "RECORDING", "PROCESSING", "READY", "FAILED"]).optional(),
      videoCallUrl: z.string().optional(),
      annotatedPdfUrl: z.string().optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const classId = String(req.params.classId);
  const existing = await prisma.classSession.findUnique({
    where: { id: classId },
    include: { schedule: true },
  });
  if (!existing) {
    res.status(404).json({ error: "Class session not found" });
    return;
  }

  const now = new Date();
  const updated = await prisma.classSession.update({
    where: { id: classId },
    data: {
      liveStatus: parsed.data.liveStatus,
      ...(parsed.data.recordingStatus ? { recordingStatus: parsed.data.recordingStatus } : {}),
      ...(parsed.data.videoCallUrl !== undefined ? { videoCallUrl: parsed.data.videoCallUrl } : {}),
      ...(parsed.data.annotatedPdfUrl !== undefined ? { annotatedPdfUrl: parsed.data.annotatedPdfUrl } : {}),
      ...(parsed.data.liveStatus === "LIVE" && !existing.startedAt ? { startedAt: now } : {}),
      ...(parsed.data.liveStatus === "ENDED" ? { endedAt: now } : {}),
    },
  });

  const scheduleStatus =
    parsed.data.liveStatus === "LIVE"
      ? "LIVE"
      : parsed.data.liveStatus === "ENDED"
      ? "COMPLETED"
      : existing.schedule.status;

  await prisma.schedule.update({
    where: { id: existing.scheduleId },
    data: { status: scheduleStatus },
  });

  emitToClass(classId, WS_EVENTS.CLASS_STATUS_CHANGED, updated);
  res.json(updated);
});

// --- ONLINE SLIDE MAP (100% Online, S3 + PostgreSQL) ---
classesRouter.post("/:classId/slides/presign", async (req, res) => {
  const parsed = z
    .object({
      slideNumber: z.number().int().positive(),
      fileName: z.string(),
      contentType: z.string().default("image/png"),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const classId = String(req.params.classId);
  const s3Key = `slide-maps/${classId}/slide-${parsed.data.slideNumber}-${Date.now()}-${parsed.data.fileName.replace(/\s+/g, "_")}`;
  const presigned = await createPresignedUploadUrl({ s3Key, contentType: parsed.data.contentType });
  res.json(presigned);
});

classesRouter.post("/:classId/slides", async (req, res) => {
  const parsed = z
    .object({
      slides: z.array(
        z.object({
          slideNumber: z.number().int().positive(),
          thumbnailUrl: z.string().url(),
          originalSlideRef: z.string().min(1),
        })
      ),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const classId = String(req.params.classId);
  const session = await prisma.classSession.findUnique({
    where: { id: classId },
    include: { schedule: true },
  });
  if (!session) {
    res.status(404).json({ error: "Class session not found" });
    return;
  }

  const results = [];
  for (const s of parsed.data.slides) {
    const slide = await prisma.slide.upsert({
      where: { classId_slideNumber: { classId, slideNumber: s.slideNumber } },
      update: {
        thumbnailUrl: s.thumbnailUrl,
        originalSlideRef: s.originalSlideRef,
        slideTimestamp: new Date(),
      },
      create: {
        classId,
        batchId: session.schedule.batchId,
        courseId: session.schedule.courseId,
        slideNumber: s.slideNumber,
        thumbnailUrl: s.thumbnailUrl,
        originalSlideRef: s.originalSlideRef,
        isCurrent: s.slideNumber === 1,
      },
    });
    results.push(slide);
  }

  res.status(201).json(results);
});

classesRouter.patch("/:classId/slides/:slideId/current", async (req, res) => {
  const classId = String(req.params.classId);
  const slideId = String(req.params.slideId);

  await prisma.$transaction([
    prisma.slide.updateMany({ where: { classId }, data: { isCurrent: false } }),
    prisma.slide.update({ where: { id: slideId }, data: { isCurrent: true, slideTimestamp: new Date() } }),
  ]);

  const activeSlide = await prisma.slide.findUnique({ where: { id: slideId } });
  emitToClass(classId, WS_EVENTS.SLIDE_CHANGED, activeSlide);
  res.json(activeSlide);
});

// --- CONTEXTUAL DOUBT MANAGEMENT ---
classesRouter.post("/:classId/doubts", async (req: AuthedRequest, res) => {
  const parsed = z
    .object({
      slideId: z.string(),
      question: z.string().min(2).max(1000),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const classId = String(req.params.classId);
  const [session, student] = await Promise.all([
    prisma.classSession.findUnique({ where: { id: classId }, include: { schedule: true } }),
    prisma.student.findUnique({ where: { userId: req.auth!.userId } }),
  ]);

  if (!session || !student) {
    res.status(404).json({ error: "Class session or student profile not found" });
    return;
  }

  const doubt = await prisma.doubt.create({
    data: {
      classId,
      batchId: session.schedule.batchId,
      studentId: student.id,
      slideId: parsed.data.slideId,
      question: parsed.data.question,
    },
    include: {
      student: { include: { user: { select: { id: true, name: true, mobile: true } } } },
      slide: { select: { id: true, slideNumber: true, thumbnailUrl: true } },
    },
  });

  emitToClass(classId, WS_EVENTS.DOUBT_CREATED, doubt);
  res.status(201).json(doubt);
});

classesRouter.patch("/:classId/doubts/:doubtId", async (req, res) => {
  const parsed = z
    .object({
      status: z.enum(["PENDING", "DISPLAYED", "RESOLVED"]),
      resolutionNote: z.string().optional(),
      displayOnMaxhub: z.boolean().optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const classId = String(req.params.classId);
  const doubtId = String(req.params.doubtId);

  const doubt = await prisma.doubt.update({
    where: { id: doubtId },
    data: {
      status: parsed.data.status,
      ...(parsed.data.resolutionNote !== undefined ? { resolutionNote: parsed.data.resolutionNote } : {}),
      ...(parsed.data.displayOnMaxhub ? { displayedOnMaxhubAt: new Date() } : {}),
      ...(parsed.data.status === "RESOLVED" ? { resolvedAt: new Date() } : {}),
    },
    include: {
      student: { include: { user: { select: { id: true, name: true, mobile: true } } } },
      slide: { select: { id: true, slideNumber: true, thumbnailUrl: true } },
    },
  });

  emitToClass(classId, WS_EVENTS.DOUBT_UPDATED, doubt);
  if (parsed.data.displayOnMaxhub) {
    emitToClass(classId, WS_EVENTS.DOUBT_DISPLAY_MAXHUB, doubt);
  }
  res.json(doubt);
});

// --- CONTEXTUAL POLL MANAGEMENT ---
classesRouter.post("/:classId/polls", async (req, res) => {
  const parsed = z
    .object({
      question: z.string().min(2),
      options: z.array(z.string().min(1)).min(2).max(6),
      publishNow: z.boolean().default(true),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const classId = String(req.params.classId);
  const poll = await prisma.poll.create({
    data: {
      classId,
      question: parsed.data.question,
      status: parsed.data.publishNow ? "LIVE" : "DRAFT",
      publishedAt: parsed.data.publishNow ? new Date() : null,
      options: {
        create: parsed.data.options.map((label, idx) => ({ label, sortOrder: idx + 1 })),
      },
    },
    include: { options: { orderBy: { sortOrder: "asc" }, include: { _count: { select: { responses: true } } } } },
  });

  if (parsed.data.publishNow) {
    emitToClass(classId, WS_EVENTS.POLL_PUBLISHED, poll);
  }
  res.status(201).json(poll);
});

classesRouter.post("/:classId/polls/:pollId/vote", async (req: AuthedRequest, res) => {
  const parsed = z.object({ optionId: z.string() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const classId = String(req.params.classId);
  const pollId = String(req.params.pollId);
  const student = await prisma.student.findUnique({ where: { userId: req.auth!.userId } });
  if (!student) {
    res.status(403).json({ error: "Only students can vote in polls" });
    return;
  }

  await prisma.pollResponse.upsert({
    where: { pollId_studentId: { pollId, studentId: student.id } },
    update: { optionId: parsed.data.optionId },
    create: { pollId, optionId: parsed.data.optionId, studentId: student.id },
  });

  const updatedPoll = await prisma.poll.findUnique({
    where: { id: pollId },
    include: {
      options: { orderBy: { sortOrder: "asc" }, include: { _count: { select: { responses: true } } } },
      _count: { select: { responses: true } },
    },
  });

  emitToClass(classId, WS_EVENTS.POLL_VOTED, updatedPoll);
  res.json(updatedPoll);
});

classesRouter.patch("/:classId/polls/:pollId/close", async (req, res) => {
  const classId = String(req.params.classId);
  const pollId = String(req.params.pollId);
  const closed = await prisma.poll.update({
    where: { id: pollId },
    data: { status: "CLOSED", closedAt: new Date() },
    include: {
      options: { orderBy: { sortOrder: "asc" }, include: { _count: { select: { responses: true } } } },
      _count: { select: { responses: true } },
    },
  });
  emitToClass(classId, WS_EVENTS.POLL_CLOSED, closed);
  res.json(closed);
});

// --- CHAT & RATING ---
classesRouter.post("/:classId/chat", async (req: AuthedRequest, res) => {
  const parsed = z.object({ message: z.string().min(1).max(1000) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const classId = String(req.params.classId);
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: req.auth!.userId },
    include: { role: true },
  });

  const msg = await prisma.chatMessage.create({
    data: {
      classId,
      senderName: user.name,
      senderRole: user.role.code,
      message: parsed.data.message,
    },
  });
  emitToClass(classId, WS_EVENTS.CHAT_MESSAGE, msg);
  res.status(201).json(msg);
});

classesRouter.post("/:classId/rating", async (req: AuthedRequest, res) => {
  const parsed = z.object({ rating: z.number().int().min(1).max(5), feedback: z.string().optional() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const classId = String(req.params.classId);
  const student = await prisma.student.findUnique({ where: { userId: req.auth!.userId } });
  if (!student) {
    res.status(403).json({ error: "Student profile required" });
    return;
  }
  const saved = await prisma.classRating.upsert({
    where: { classId_studentId: { classId, studentId: student.id } },
    update: { rating: parsed.data.rating, feedback: parsed.data.feedback },
    create: { classId, studentId: student.id, rating: parsed.data.rating, feedback: parsed.data.feedback },
  });
  res.json(saved);
});
