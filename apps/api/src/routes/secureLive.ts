import { Router } from "express";
import { z } from "zod";
import { prisma } from "@jkrankers/db";
import { requireAuth, requirePermission } from "../lib/auth";

export const secureLiveRouter = Router();
secureLiveRouter.use(requireAuth);

secureLiveRouter.get("/channels", requirePermission("secure_live:manage"), async (_req, res) => {
  const channels = await prisma.awsLiveChannel.findMany({
    include: {
      studio: { select: { id: true, name: true, code: true } },
      _count: { select: { schedules: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json(channels);
});

secureLiveRouter.post("/channels", requirePermission("secure_live:manage"), async (req, res) => {
  const parsed = z
    .object({
      name: z.string().min(2),
      channelArn: z.string().optional(),
      awsRegion: z.string().default("ap-south-1"),
      ingestUrl: z.string().min(5),
      streamKey: z.string().min(2),
      playbackUrl: z.string().min(5),
      channelType: z.string().default("AWS_IVS_MANUAL"),
      studioId: z.string().optional(),
      notes: z.string().optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const channel = await prisma.awsLiveChannel.create({
    data: parsed.data,
    include: { studio: { select: { id: true, name: true, code: true } } },
  });
  res.status(201).json(channel);
});

secureLiveRouter.patch("/channels/:id", requirePermission("secure_live:manage"), async (req, res) => {
  const parsed = z
    .object({
      name: z.string().min(2).optional(),
      ingestUrl: z.string().optional(),
      streamKey: z.string().optional(),
      playbackUrl: z.string().optional(),
      studioId: z.string().nullable().optional(),
      isActive: z.boolean().optional(),
      notes: z.string().optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const updated = await prisma.awsLiveChannel.update({
    where: { id: String(req.params.id) },
    data: parsed.data,
  });
  res.json(updated);
});

secureLiveRouter.delete("/channels/:id", requirePermission("secure_live:manage"), async (req, res) => {
  await prisma.awsLiveChannel.delete({ where: { id: String(req.params.id) } });
  res.json({ deleted: true });
});
