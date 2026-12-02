import { Router } from "express";
import { z } from "zod";
import { prisma } from "@jkrankers/db";
import { requireAuth, requirePermission } from "../lib/auth";
import { invalidateReadCache, withReadCache } from "../lib/readCache";

export const bannersRouter = Router();
bannersRouter.use(requireAuth);

bannersRouter.use((req, res, next) => {
  if (req.method !== "GET") {
    res.on("finish", () => {
      if (res.statusCode < 400) invalidateReadCache("banners:");
    });
  }
  next();
});

bannersRouter.get("/", requirePermission("batches:manage"), async (_req, res) => {
  const banners = await withReadCache("banners:all", 60_000, () =>
    prisma.banner.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    })
  );
  res.json(banners);
});

bannersRouter.post("/", requirePermission("batches:manage"), async (req, res) => {
  const parsed = z
    .object({
      title: z.string().min(1),
      badge: z.string().optional(),
      subtitle: z.string().optional(),
      ctaText: z.string().optional(),
      accent: z.string().optional(),
      imageUrl: z.string().optional(),
      targetUrl: z.string().optional(),
      platform: z.string().optional(),
      isActive: z.boolean().optional(),
      sortOrder: z.number().int().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const created = await prisma.banner.create({ data: parsed.data });
  res.status(201).json(created);
});

bannersRouter.patch("/:id", requirePermission("batches:manage"), async (req, res) => {
  const parsed = z
    .object({
      title: z.string().min(1).optional(),
      badge: z.string().optional(),
      subtitle: z.string().optional(),
      ctaText: z.string().optional(),
      accent: z.string().optional(),
      imageUrl: z.string().optional(),
      targetUrl: z.string().optional(),
      platform: z.string().optional(),
      isActive: z.boolean().optional(),
      sortOrder: z.number().int().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const updated = await prisma.banner.update({
    where: { id: String(req.params.id) },
    data: parsed.data,
  });
  res.json(updated);
});

bannersRouter.delete("/:id", requirePermission("batches:manage"), async (req, res) => {
  await prisma.banner.delete({ where: { id: String(req.params.id) } });
  res.json({ ok: true });
});
