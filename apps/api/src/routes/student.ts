import { Router } from "express";
import { prisma } from "@jkrankers/db";
import { AuthedRequest, requireAuth } from "../lib/auth";

export const studentRouter = Router();

let publicCatalogCache: { expiresAt: number; payload: unknown } | null = null;

export function invalidateStudentPublicCache() {
  publicCatalogCache = null;
}

studentRouter.get("/public", async (_req, res) => {
  if (publicCatalogCache && publicCatalogCache.expiresAt > Date.now()) {
    res.json(publicCatalogCache.payload);
    return;
  }

  const [banners, categories, batches, siteSettings] = await Promise.all([
    prisma.banner.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
    prisma.batchCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, description: true, group: true, sortOrder: true, isActive: true },
    }),
    prisma.batch.findMany({
      where: { isActive: true, visibility: { not: "HIDDEN" } },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        course: { select: { title: true, description: true } },
        subjects: {
          include: {
            subject: { select: { name: true } },
            faculty: { include: { user: { select: { name: true } } } },
          },
        },
      },
      orderBy: { startDate: "asc" },
    }),
    prisma.siteSettings.findUnique({ where: { id: "default" } }),
  ]);

  const payload = {
    banners,
    categories,
    batches: batches.map((b) => ({
      id: b.id,
      categoryId: b.categoryId,
      categoryName: b.category.name,
      name: b.name,
      code: b.code,
      tagline: b.tagline || b.course?.title || b.course?.description || "",
      description: b.description || "",
      subjects: b.subjects.map((bs) => bs.subject.name),
      language: b.language || "HINGLISH",
      fee: Number(b.fee),
      discount: b.discount || 0,
      startDate: b.startDate.toISOString(),
      endDate: b.endDate ? b.endDate.toISOString() : undefined,
      thumbnailUrl: b.thumbnailUrl || "",
      faculty: b.subjects.find((bs) => bs.faculty)?.faculty?.user.name || "JK Rankers Academic Faculty",
      highlights: ["Daily Live Interactive Classes", "Handwritten Notes & DPPs", "Regular Mock Tests"],
    })),
    siteSettings: siteSettings || undefined,
  };

  publicCatalogCache = { expiresAt: Date.now() + 30_000, payload };
  res.json(payload);
});

studentRouter.use(requireAuth);

studentRouter.get("/dashboard", async (req: AuthedRequest, res) => {
  const student = await prisma.student.findUnique({
    where: { userId: req.auth!.userId },
    include: {
      user: { select: { name: true, mobile: true, userCode: true, email: true } },
      enrollments: {
        where: { status: "ACTIVE" },
        include: {
          batch: {
            include: {
              category: true,
              course: true,
              schedules: {
                include: {
                  subject: true,
                  faculty: { include: { user: { select: { name: true, avatarUrl: true } } } },
                  channel: { select: { playbackUrl: true } },
                  classSession: { select: { id: true, liveStatus: true, recordingStatus: true } },
                },
                orderBy: { startTime: "desc" },
              },
              secureVideos: { where: { isPublished: true }, orderBy: { createdAt: "desc" } },
              studyMaterials: { where: { isPublished: true }, orderBy: { createdAt: "desc" } },
            },
          },
        },
      },
      payments: {
        include: { batch: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!student) {
    res.status(404).json({ error: "Student profile not found" });
    return;
  }

  const notifications = await prisma.notification.findMany({
    where: { OR: [{ userId: req.auth!.userId }, { targetRole: "STUDENT" }, { targetRole: null }] },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  res.json({ student, notifications });
});

studentRouter.patch("/profile", async (req: AuthedRequest, res) => {
  const name = String(req.body?.name || "").trim();
  if (name.length < 2) {
    res.status(400).json({ error: "Name must be at least 2 characters" });
    return;
  }
  const updated = await prisma.user.update({
    where: { id: req.auth!.userId },
    data: { name },
    select: { name: true },
  });
  res.json(updated);
});

studentRouter.post("/enroll", async (req: AuthedRequest, res) => {
  const batchId = req.body?.batchId ? String(req.body.batchId) : "";
  if (!batchId) {
    res.status(400).json({ error: "batchId is required" });
    return;
  }

  const [student, batch] = await Promise.all([
    prisma.student.findUnique({ where: { userId: req.auth!.userId } }),
    prisma.batch.findUnique({ where: { id: batchId } }),
  ]);

  if (!student) {
    res.status(404).json({ error: "Student profile not found" });
    return;
  }
  if (!batch) {
    res.status(404).json({ error: "Batch not found" });
    return;
  }

  await prisma.enrollment.upsert({
    where: { studentId_batchId: { studentId: student.id, batchId: batch.id } },
    update: { status: "ACTIVE" },
    create: { studentId: student.id, batchId: batch.id, status: "ACTIVE" },
  });

  const existingPayment = await prisma.payment.findFirst({
    where: { studentId: student.id, batchId: batch.id, status: "PAID" },
  });
  if (!existingPayment) {
    await prisma.payment.create({
      data: {
        transactionId: `TXN-${Date.now()}`,
        studentId: student.id,
        batchId: batch.id,
        amount: batch.fee,
        status: "PAID",
        paidAt: new Date(),
      },
    });
  }

  const [updatedStudent, notifications] = await Promise.all([
    prisma.student.findUnique({
      where: { userId: req.auth!.userId },
      include: {
        user: { select: { name: true, mobile: true, userCode: true, email: true } },
        enrollments: {
          where: { status: "ACTIVE" },
          include: {
            batch: {
              include: {
                category: true,
                course: true,
                schedules: {
                  include: {
                    subject: true,
                    faculty: { include: { user: { select: { name: true, avatarUrl: true } } } },
                    channel: { select: { playbackUrl: true } },
                    classSession: { select: { id: true, liveStatus: true, recordingStatus: true } },
                  },
                  orderBy: { startTime: "desc" },
                },
                secureVideos: { where: { isPublished: true }, orderBy: { createdAt: "desc" } },
                studyMaterials: { where: { isPublished: true }, orderBy: { createdAt: "desc" } },
              },
            },
          },
        },
        payments: {
          include: { batch: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
    prisma.notification.findMany({
      where: { OR: [{ userId: req.auth!.userId }, { targetRole: "STUDENT" }, { targetRole: null }] },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  res.json({ student: updatedStudent, notifications });
});
