import { Router } from "express";
import { z } from "zod";
import { prisma } from "@jkrankers/db";
import { requireAuth, requirePermission } from "../lib/auth";
import { createPresignedUploadUrl } from "../lib/s3";

export const managementRouter = Router();
managementRouter.use(requireAuth);

// --- Batch Categories ---
managementRouter.get("/categories", async (_req, res) => {
  const categories = await prisma.batchCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { courses: true, batches: true } } },
  });
  res.json(categories);
});

managementRouter.post("/categories", requirePermission("categories:manage"), async (req, res) => {
  const parsed = z
    .object({
      name: z.string().min(2),
      slug: z.string().min(2),
      description: z.string().optional(),
      group: z.enum(["SCHOOL", "COMPETITIVE"]).optional(),
      sortOrder: z.number().int().optional(),
      isActive: z.boolean().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const created = await prisma.batchCategory.create({ data: parsed.data });
  res.status(201).json(created);
});

managementRouter.patch("/categories/:id", requirePermission("categories:manage"), async (req, res) => {
  const parsed = z
    .object({
      name: z.string().min(2).optional(),
      slug: z.string().min(2).optional(),
      description: z.string().optional(),
      group: z.enum(["SCHOOL", "COMPETITIVE"]).optional(),
      isActive: z.boolean().optional(),
      sortOrder: z.number().int().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const updated = await prisma.batchCategory.update({
    where: { id: String(req.params.id) },
    data: parsed.data,
  });
  res.json(updated);
});

// --- Courses ---
managementRouter.get("/courses", async (req, res) => {
  const categoryId = req.query.categoryId ? String(req.query.categoryId) : undefined;
  const courses = await prisma.course.findMany({
    where: categoryId ? { categoryId } : undefined,
    include: {
      category: true,
      _count: { select: { batches: true, subjects: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json(courses);
});

managementRouter.post("/courses", requirePermission("courses:manage"), async (req, res) => {
  const parsed = z
    .object({
      categoryId: z.string(),
      title: z.string().min(2),
      code: z.string().min(2),
      description: z.string().optional(),
      price: z.number().nonnegative().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const created = await prisma.course.create({ data: parsed.data });
  res.status(201).json(created);
});

// --- Subjects ---
managementRouter.get("/subjects", async (_req, res) => {
  const subjects = await prisma.subject.findMany({
    include: { course: { select: { id: true, title: true } } },
    orderBy: { name: "asc" },
  });
  res.json(subjects);
});

managementRouter.post("/subjects", requirePermission("courses:manage"), async (req, res) => {
  const parsed = z
    .object({
      courseId: z.string().optional(),
      name: z.string().min(2),
      code: z.string().min(2),
      description: z.string().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const created = await prisma.subject.create({ data: parsed.data });
  res.status(201).json(created);
});

// --- Batches ---
managementRouter.get("/batches", async (req, res) => {
  const categoryId = req.query.categoryId ? String(req.query.categoryId) : undefined;
  const batches = await prisma.batch.findMany({
    where: categoryId ? { categoryId } : undefined,
    include: {
      category: true,
      course: true,
      subjects: {
        include: {
          subject: true,
          faculty: { include: { user: { select: { id: true, name: true, mobile: true } } } },
        },
      },
      _count: { select: { enrollments: true, schedules: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json(batches);
});

managementRouter.post("/batches", requirePermission("batches:manage"), async (req, res) => {
  const parsed = z
    .object({
      categoryId: z.string(),
      courseId: z.string().optional(),
      name: z.string().min(2),
      code: z.string().min(2),
      tagline: z.string().optional(),
      description: z.string().optional(),
      language: z.string().optional(),
      thumbnailUrl: z.string().optional(),
      startDate: z.string(),
      endDate: z.string().optional(),
      fee: z.number().nonnegative().optional(),
      discount: z.number().int().min(0).max(100).optional(),
      visibility: z.enum(["PUBLIC", "HIDDEN"]).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  let courseId = parsed.data.courseId;
  if (!courseId) {
    const firstCourse = await prisma.course.findFirst({
      where: { categoryId: parsed.data.categoryId },
    });
    if (firstCourse) {
      courseId = firstCourse.id;
    } else {
      const autoCourse = await prisma.course.create({
        data: {
          categoryId: parsed.data.categoryId,
          title: parsed.data.name,
          code: `CRS-${Date.now()}`,
          price: parsed.data.fee ?? 0,
        },
      });
      courseId = autoCourse.id;
    }
  }
  const created = await prisma.batch.create({
    data: {
      categoryId: parsed.data.categoryId,
      courseId,
      name: parsed.data.name,
      code: parsed.data.code,
      tagline: parsed.data.tagline,
      description: parsed.data.description,
      language: parsed.data.language || "HINGLISH",
      thumbnailUrl: parsed.data.thumbnailUrl,
      startDate: new Date(parsed.data.startDate),
      endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
      fee: parsed.data.fee ?? 0,
      discount: parsed.data.discount ?? 0,
      visibility: parsed.data.visibility || "PUBLIC",
    },
  });
  res.status(201).json(created);
});

managementRouter.patch("/batches/:id", requirePermission("batches:manage"), async (req, res) => {
  const parsed = z
    .object({
      categoryId: z.string().optional(),
      name: z.string().min(2).optional(),
      code: z.string().min(2).optional(),
      tagline: z.string().optional(),
      description: z.string().optional(),
      language: z.string().optional(),
      thumbnailUrl: z.string().optional(),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
      fee: z.number().nonnegative().optional(),
      discount: z.number().int().min(0).max(100).optional(),
      visibility: z.enum(["PUBLIC", "HIDDEN"]).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const updated = await prisma.batch.update({
    where: { id: String(req.params.id) },
    data: {
      ...(parsed.data.categoryId ? { categoryId: parsed.data.categoryId } : {}),
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.code ? { code: parsed.data.code } : {}),
      ...(parsed.data.tagline !== undefined ? { tagline: parsed.data.tagline } : {}),
      ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
      ...(parsed.data.language !== undefined ? { language: parsed.data.language } : {}),
      ...(parsed.data.thumbnailUrl !== undefined ? { thumbnailUrl: parsed.data.thumbnailUrl } : {}),
      ...(parsed.data.startDate ? { startDate: new Date(parsed.data.startDate) } : {}),
      ...(parsed.data.endDate !== undefined
        ? { endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null }
        : {}),
      ...(parsed.data.fee !== undefined ? { fee: parsed.data.fee } : {}),
      ...(parsed.data.discount !== undefined ? { discount: parsed.data.discount } : {}),
      ...(parsed.data.visibility !== undefined ? { visibility: parsed.data.visibility } : {}),
    },
  });
  res.json(updated);
});

managementRouter.delete("/batches/:id", requirePermission("batches:manage"), async (req, res) => {
  await prisma.batch.delete({ where: { id: String(req.params.id) } });
  res.json({ ok: true });
});

managementRouter.post("/batches/:batchId/subjects", requirePermission("batches:manage"), async (req, res) => {
  const parsed = z
    .object({
      subjectId: z.string(),
      facultyId: z.string().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const batchId = String(req.params.batchId);
  const assigned = await prisma.batchSubject.upsert({
    where: { batchId_subjectId: { batchId, subjectId: parsed.data.subjectId } },
    update: { facultyId: parsed.data.facultyId || null },
    create: {
      batchId,
      subjectId: parsed.data.subjectId,
      facultyId: parsed.data.facultyId || null,
    },
  });
  res.json(assigned);
});

// --- Enrollments ---
managementRouter.post("/enrollments", requirePermission("batches:manage"), async (req, res) => {
  const parsed = z
    .object({
      studentId: z.string(),
      batchId: z.string(),
      expiresAt: z.string().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const enrollment = await prisma.enrollment.upsert({
    where: {
      studentId_batchId: { studentId: parsed.data.studentId, batchId: parsed.data.batchId },
    },
    update: {
      status: "ACTIVE",
      expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
    },
    create: {
      studentId: parsed.data.studentId,
      batchId: parsed.data.batchId,
      status: "ACTIVE",
      expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
    },
  });
  res.status(201).json(enrollment);
});

// --- Faculty ---
managementRouter.get("/faculty", async (_req, res) => {
  const faculty = await prisma.faculty.findMany({
    include: {
      user: {
        select: { id: true, userCode: true, name: true, mobile: true, email: true, status: true },
      },
      batchSubjects: { include: { batch: true, subject: true } },
      _count: { select: { schedules: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json(faculty);
});

// --- Students ---
managementRouter.get("/students", async (_req, res) => {
  const students = await prisma.student.findMany({
    include: {
      user: {
        select: { id: true, userCode: true, name: true, mobile: true, email: true, status: true },
      },
      enrollments: { include: { batch: { select: { id: true, name: true, code: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json(students);
});

// --- Study Materials ---
managementRouter.get("/study-materials", async (req, res) => {
  const batchId = req.query.batchId ? String(req.query.batchId) : undefined;
  const materials = await prisma.studyMaterial.findMany({
    where: batchId ? { batchId } : undefined,
    include: { batch: { select: { id: true, name: true } }, subject: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(materials);
});

managementRouter.post("/study-materials/presign", requirePermission("batches:manage"), async (req, res) => {
  const parsed = z
    .object({
      batchId: z.string(),
      fileName: z.string(),
      contentType: z.string().default("application/pdf"),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const s3Key = `study-materials/${parsed.data.batchId}/${Date.now()}-${parsed.data.fileName.replace(/\s+/g, "_")}`;
  const presigned = await createPresignedUploadUrl({ s3Key, contentType: parsed.data.contentType });
  res.json(presigned);
});

managementRouter.post("/study-materials", requirePermission("batches:manage"), async (req, res) => {
  const parsed = z
    .object({
      title: z.string().min(2),
      fileType: z.string().default("PDF"),
      s3Key: z.string(),
      fileUrl: z.string().url(),
      batchId: z.string(),
      subjectId: z.string().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const created = await prisma.studyMaterial.create({ data: parsed.data });
  res.status(201).json(created);
});
