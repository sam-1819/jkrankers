import { Router } from "express";
import { z } from "zod";
import { prisma } from "@jkrankers/db";
import { requireAuth, requirePermission } from "../lib/auth";

export const schedulesRouter = Router();
schedulesRouter.use(requireAuth);

async function generateUnique4DigitCode(): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    const existing = await prisma.schedule.findUnique({ where: { scheduleCode: code } });
    if (!existing) return code;
  }
  throw new Error("Could not generate unique 4-digit schedule code");
}

schedulesRouter.get("/studios", async (_req, res) => {
  const studios = await prisma.studio.findMany({
    include: { channels: true, _count: { select: { schedules: true } } },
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

schedulesRouter.get("/", async (req, res) => {
  const batchId = req.query.batchId ? String(req.query.batchId) : undefined;
  const facultyId = req.query.facultyId ? String(req.query.facultyId) : undefined;
  const status = req.query.status ? String(req.query.status) : undefined;

  const schedules = await prisma.schedule.findMany({
    where: {
      ...(batchId ? { batchId } : {}),
      ...(facultyId ? { facultyId } : {}),
      ...(status ? { status: status as "SCHEDULED" | "LIVE" | "COMPLETED" | "CANCELLED" } : {}),
    },
    include: {
      course: { select: { id: true, title: true } },
      batch: { select: { id: true, name: true, code: true } },
      subject: { select: { id: true, name: true } },
      faculty: { include: { user: { select: { id: true, name: true, avatarUrl: true } } } },
      studio: { select: { id: true, name: true, code: true } },
      channel: { select: { id: true, name: true, ingestUrl: true, playbackUrl: true } },
      classSession: { select: { id: true, liveStatus: true, recordingStatus: true } },
    },
    orderBy: { startTime: "desc" },
  });
  res.json(schedules);
});

schedulesRouter.get("/by-code/:code", async (req, res) => {
  const schedule = await prisma.schedule.findUnique({
    where: { scheduleCode: String(req.params.code) },
    include: {
      course: true,
      batch: true,
      subject: true,
      faculty: { include: { user: { select: { id: true, name: true, email: true } } } },
      studio: true,
      channel: true,
      classSession: {
        include: {
          slides: { orderBy: { slideNumber: "asc" } },
        },
      },
    },
  });

  if (!schedule) {
    res.status(404).json({ error: "No schedule found for this 4-digit code" });
    return;
  }
  res.json(schedule);
});

schedulesRouter.post("/", requirePermission("schedules:manage"), async (req, res) => {
  const parsed = z
    .object({
      courseId: z.string(),
      batchId: z.string(),
      facultyId: z.string(),
      subjectId: z.string(),
      studioId: z.string(),
      channelId: z.string().optional(),
      topic: z.string().min(2),
      date: z.string(),
      startTime: z.string(),
      endTime: z.string(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const scheduleCode = await generateUnique4DigitCode();

  const schedule = await prisma.schedule.create({
    data: {
      scheduleCode,
      courseId: parsed.data.courseId,
      batchId: parsed.data.batchId,
      facultyId: parsed.data.facultyId,
      subjectId: parsed.data.subjectId,
      studioId: parsed.data.studioId,
      channelId: parsed.data.channelId || null,
      topic: parsed.data.topic,
      date: new Date(parsed.data.date),
      startTime: new Date(parsed.data.startTime),
      endTime: new Date(parsed.data.endTime),
      classSession: {
        create: {
          liveStatus: "NOT_STARTED",
          recordingStatus: "NONE",
        },
      },
    },
    include: { classSession: true },
  });

  res.status(201).json(schedule);
});
