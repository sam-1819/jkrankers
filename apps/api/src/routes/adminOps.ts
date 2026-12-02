import { Router } from "express";
import { z } from "zod";
import { prisma } from "@jkrankers/db";
import { requireAuth, requirePermission } from "../lib/auth";
import { invalidateReadCache, withReadCache } from "../lib/readCache";

export const adminOpsRouter = Router();
adminOpsRouter.use(requireAuth);

adminOpsRouter.use((req, res, next) => {
  if (req.method !== "GET") {
    res.on("finish", () => {
      if (res.statusCode < 400) invalidateReadCache("admin:");
    });
  }
  next();
});

adminOpsRouter.get("/dashboard", requirePermission("reports:view"), async (_req, res) => {
  const payload = await withReadCache("admin:dashboard", 30_000, async () => {
    const [totalUsers, totalStudents, totalFaculty, activeBatches, liveClasses, totalChannels, totalVideos] =
      await Promise.all([
        prisma.user.count(),
        prisma.student.count(),
        prisma.faculty.count(),
        prisma.batch.count({ where: { isActive: true } }),
        prisma.classSession.count({ where: { liveStatus: "LIVE" } }),
        prisma.awsLiveChannel.count({ where: { isActive: true } }),
        prisma.secureVideo.count(),
      ]);

    const upcomingSchedules = await prisma.schedule.findMany({
      take: 6,
      orderBy: { startTime: "asc" },
      include: {
        batch: { select: { name: true } },
        subject: { select: { name: true } },
        faculty: { include: { user: { select: { name: true } } } },
        classSession: { select: { id: true, liveStatus: true } },
      },
    });

    return {
      metrics: {
        totalUsers,
        totalStudents,
        totalFaculty,
        activeBatches,
        liveClasses,
        totalChannels,
        totalVideos,
      },
      upcomingSchedules,
    };
  });

  res.json(payload);
});

adminOpsRouter.get("/payments", requirePermission("payments:manage"), async (_req, res) => {
  const payments = await withReadCache("admin:payments", 45_000, () =>
    prisma.payment.findMany({
      include: {
        student: { include: { user: { select: { name: true, mobile: true } } } },
        batch: { select: { name: true, code: true } },
      },
      orderBy: { createdAt: "desc" },
    })
  );
  res.json(payments);
});

adminOpsRouter.post("/payments", requirePermission("payments:manage"), async (req, res) => {
  const parsed = z
    .object({
      studentId: z.string(),
      batchId: z.string(),
      amount: z.number().positive(),
      status: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).default("PENDING"),
      transactionId: z.string().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const payment = await prisma.payment.create({
    data: {
      ...parsed.data,
      paidAt: parsed.data.status === "PAID" ? new Date() : null,
    },
  });
  res.status(201).json(payment);
});

adminOpsRouter.get("/notifications", requirePermission("notifications:send"), async (_req, res) => {
  const notifications = await prisma.notification.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  res.json(notifications);
});

adminOpsRouter.post("/notifications", requirePermission("notifications:send"), async (req, res) => {
  const parsed = z
    .object({
      title: z.string().min(2),
      body: z.string().min(2),
      targetRole: z.string().optional(),
      userId: z.string().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const created = await prisma.notification.create({ data: parsed.data });
  res.status(201).json(created);
});

adminOpsRouter.get("/activity-logs", requirePermission("settings:manage"), async (_req, res) => {
  const logs = await prisma.activityLog.findMany({
    include: { actor: { select: { name: true, userCode: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  res.json(logs);
});

adminOpsRouter.get("/site-settings", requirePermission("settings:manage"), async (_req, res) => {
  const settings = await prisma.siteSettings.findUnique({ where: { id: "default" } });
  res.json(
    settings || {
      brandName: "JK Rankers",
      tagline: "Focused coaching for JEE, NEET & Board aspirants with top mentors across Jammu & Kashmir.",
      supportEmail: "support@jkrankers.com",
      supportPhone: "+91 98765 43210",
      whatsappNumber: "+91 98765 43210",
      address: "Residency Road, Srinagar & Jammu, J&K",
      supportHours: "Mon - Sat • 9:00 AM - 7:00 PM",
      playStoreUrl: "",
      appStoreUrl: "",
      socialLinks: {},
      legal: {},
    }
  );
});

adminOpsRouter.put("/site-settings", requirePermission("settings:manage"), async (req, res) => {
  const data = {
    brandName: req.body?.brandName ? String(req.body.brandName) : "JK Rankers",
    tagline: req.body?.tagline !== undefined ? String(req.body.tagline) : undefined,
    supportEmail: req.body?.supportEmail !== undefined ? String(req.body.supportEmail) : undefined,
    supportPhone: req.body?.supportPhone !== undefined ? String(req.body.supportPhone) : undefined,
    whatsappNumber: req.body?.whatsappNumber !== undefined ? String(req.body.whatsappNumber) : undefined,
    address: req.body?.address !== undefined ? String(req.body.address) : undefined,
    supportHours: req.body?.supportHours !== undefined ? String(req.body.supportHours) : undefined,
    playStoreUrl: req.body?.playStoreUrl !== undefined ? String(req.body.playStoreUrl) : undefined,
    appStoreUrl: req.body?.appStoreUrl !== undefined ? String(req.body.appStoreUrl) : undefined,
    socialLinks: req.body?.socialLinks ?? undefined,
    legal: req.body?.legal ?? undefined,
  };
  const updated = await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: data,
    create: { id: "default", ...data },
  });
  res.json(updated);
});
