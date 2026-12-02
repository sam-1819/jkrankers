import { Router } from "express";
import { z } from "zod";
import { prisma } from "@jkrankers/db";
import { requireAuth, requirePermission } from "../lib/auth";
import { createPresignedUploadUrl } from "../lib/s3";

export const secureVideosRouter = Router();
secureVideosRouter.use(requireAuth);

secureVideosRouter.get("/", requirePermission("secure_videos:manage"), async (req, res) => {
  const batchId = req.query.batchId ? String(req.query.batchId) : undefined;
  const parsedSourceType = z.enum(["LIVE_RECORDING", "MANUAL_UPLOAD"]).optional().safeParse(
    req.query.sourceType ? String(req.query.sourceType) : undefined
  );
  if (!parsedSourceType.success) {
    res.status(400).json({ error: "Invalid secure video source type." });
    return;
  }
  const sourceType = parsedSourceType.data;

  const videos = await prisma.secureVideo.findMany({
    where: {
      ...(batchId ? { batchId } : {}),
      ...(sourceType ? { sourceType } : {}),
    },
    include: {
      batch: { select: { id: true, name: true, code: true } },
      classSession: {
        include: {
          schedule: { select: { topic: true, scheduleCode: true, date: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  res.json(videos);
});

secureVideosRouter.post("/presign", requirePermission("secure_videos:manage"), async (req, res) => {
  const parsed = z
    .object({
      fileName: z.string().min(1),
      contentType: z.string().default("video/mp4"),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const s3Key = `secure-videos/manual/${Date.now()}-${parsed.data.fileName.replace(/\s+/g, "_")}`;
  const presigned = await createPresignedUploadUrl({
    s3Key,
    contentType: parsed.data.contentType,
    expiresInSeconds: 3600,
  });

  res.json(presigned);
});

secureVideosRouter.post("/", requirePermission("secure_videos:manage"), async (req, res) => {
  const parsed = z
    .object({
      title: z.string().min(2),
      description: z.string().optional(),
      sourceType: z.enum(["LIVE_RECORDING", "MANUAL_UPLOAD"]).default("MANUAL_UPLOAD"),
      batchId: z.string().optional(),
      classId: z.string().optional(),
      s3Key: z.string().min(2),
      playbackUrl: z.string().min(5),
      durationSec: z.number().int().optional(),
      isPublished: z.boolean().default(true),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const video = await prisma.secureVideo.create({
    data: parsed.data,
  });
  res.status(201).json(video);
});

secureVideosRouter.patch("/:id", requirePermission("secure_videos:manage"), async (req, res) => {
  const parsed = z
    .object({
      title: z.string().min(2).optional(),
      description: z.string().optional(),
      isPublished: z.boolean().optional(),
      batchId: z.string().nullable().optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const updated = await prisma.secureVideo.update({
    where: { id: String(req.params.id) },
    data: parsed.data,
  });
  res.json(updated);
});

secureVideosRouter.delete("/:id", requirePermission("secure_videos:manage"), async (req, res) => {
  const deleted = await prisma.secureVideo.deleteMany({ where: { id: String(req.params.id) } });
  if (!deleted.count) {
    res.status(404).json({ error: "Secure video not found." });
    return;
  }
  res.json({ ok: true });
});
