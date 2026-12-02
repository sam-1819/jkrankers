import { Router } from "express";
import { randomBytes } from "crypto";
import { z } from "zod";
import { prisma } from "@jkrankers/db";
import {
  AuthedRequest,
  hashPassword,
  requireAuth,
  requireAnyPermission,
  requirePermission,
} from "../lib/auth";
import { createPresignedUploadUrl } from "../lib/s3";
import { invalidateStudentPublicCache } from "./student";
import { invalidateReadCache, withReadCache } from "../lib/readCache";

const facultyProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  subject: z.string(),
  experience: z.string(),
  photoUrl: z.string().optional().default(""),
});

export const managementRouter = Router();
managementRouter.use(requireAuth);

// Auto-invalidate management read cache on any mutation
managementRouter.use((req, res, next) => {
  if (req.method !== "GET") {
    res.on("finish", () => {
      if (res.statusCode < 400) {
        invalidateReadCache("mgmt:");
      }
    });
  }
  next();
});

// --- Batch Categories ---
managementRouter.get(
  "/categories",
  requireAnyPermission("categories:manage", "batches:manage"),
  async (_req, res) => {
  const categories = await withReadCache("mgmt:categories", 60_000, () =>
    prisma.batchCategory.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { courses: true, batches: true } } },
    })
  );
  res.json(categories);
  }
);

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

managementRouter.delete("/categories/:id", requirePermission("categories:manage"), async (req, res) => {
  const deleted = await prisma.batchCategory.deleteMany({ where: { id: String(req.params.id) } });
  if (!deleted.count) {
    res.status(404).json({ error: "Category not found." });
    return;
  }
  res.json({ ok: true });
});

// --- Courses ---
managementRouter.get(
  "/courses",
  requireAnyPermission("courses:manage", "batches:manage"),
  async (req, res) => {
  const categoryId = req.query.categoryId ? String(req.query.categoryId) : undefined;
  const courses = await prisma.course.findMany({
    where: categoryId ? { categoryId } : undefined,
    include: {
      category: true,
      _count: { select: { batches: true, subjects: true } },
    },
    orderBy: { createdAt: "desc" },
    }
  );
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
managementRouter.get(
  "/subjects",
  requireAnyPermission("courses:manage", "batches:manage", "faculty:manage"),
  async (_req, res) => {
  const subjects = await withReadCache("mgmt:subjects", 60_000, () =>
    prisma.subject.findMany({
      include: { course: { select: { id: true, title: true } } },
      orderBy: { name: "asc" },
    })
  );
  res.json(subjects);
  }
);

managementRouter.post("/subjects", requirePermission("courses:manage"), async (req, res) => {
  const parsed = z
    .object({
      courseId: z.string().optional(),
      name: z.string().min(2),
      code: z.string().min(2).optional().or(z.literal("")),
      description: z.string().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const cleanName = parsed.data.name.trim();
  const prefix = cleanName.replace(/[^a-zA-Z0-9]/g, "").slice(0, 4).toUpperCase() || "SUB";
  const finalCode =
    parsed.data.code && parsed.data.code.trim().length >= 2
      ? parsed.data.code.trim().toUpperCase()
      : `${prefix}-${Date.now().toString().slice(-4)}`;

  const existing = await prisma.subject.findUnique({ where: { code: finalCode } });
  if (existing) {
    res.status(400).json({ error: `Subject code "${finalCode}" already exists.` });
    return;
  }

  const created = await prisma.subject.create({
    data: {
      courseId: parsed.data.courseId || null,
      name: cleanName,
      code: finalCode,
      description: parsed.data.description?.trim() || null,
    },
  });
  res.status(201).json(created);
});

managementRouter.delete("/subjects/:id", requirePermission("courses:manage"), async (req, res) => {
  await prisma.subject.delete({ where: { id: String(req.params.id) } });
  res.json({ ok: true });
});

// --- Batches ---
managementRouter.get("/batches", requirePermission("batches:manage"), async (req, res) => {
  const categoryId = req.query.categoryId ? String(req.query.categoryId) : undefined;
  const batches = await withReadCache(`mgmt:batches:${categoryId || "all"}`, 60_000, () =>
    prisma.batch.findMany({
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
    })
  );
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
      visibility: z.string().optional(),
      facultyProfiles: z.array(facultyProfileSchema).optional(),
      highlights: z.array(z.string()).optional(),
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
      facultyProfiles: parsed.data.facultyProfiles ?? [],
      highlights: parsed.data.highlights ?? [],
    },
  });
  invalidateStudentPublicCache();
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
      visibility: z.string().optional(),
      facultyProfiles: z.array(facultyProfileSchema).optional(),
      highlights: z.array(z.string()).optional(),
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
      ...(parsed.data.facultyProfiles !== undefined ? { facultyProfiles: parsed.data.facultyProfiles } : {}),
      ...(parsed.data.highlights !== undefined ? { highlights: parsed.data.highlights } : {}),
    },
  });
  invalidateStudentPublicCache();
  res.json(updated);
});

managementRouter.delete("/batches/:id", requirePermission("batches:manage"), async (req, res) => {
  await prisma.batch.delete({ where: { id: String(req.params.id) } });
  invalidateStudentPublicCache();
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
managementRouter.get(
  "/faculty",
  requireAnyPermission("faculty:manage", "batches:manage", "schedules:manage"),
  async (_req, res) => {
    const result = await withReadCache("mgmt:faculty", 60_000, async () => {
      const faculty = await prisma.faculty.findMany({
        include: {
          user: {
            select: { id: true, userCode: true, name: true, mobile: true, email: true, status: true },
          },
          facultySubjects: { include: { subject: { select: { id: true, name: true } } } },
          batchSubjects: { include: { batch: true, subject: true } },
          _count: { select: { schedules: true } },
        },
        orderBy: { createdAt: "desc" },
      });
      return faculty.map(({ facultySubjects, ...item }) => ({
        ...item,
        subjects: facultySubjects.map(({ subject }) => subject),
      }));
    });
    res.json(result);
  }
);

managementRouter.post("/faculty", requirePermission("faculty:manage"), async (req: AuthedRequest, res) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(100),
      mobile: z.string().trim().regex(/^\+?[0-9()\-\s]{8,18}$/),
      email: z.string().trim().email().optional().or(z.literal("")),
      password: z.string().min(8).max(128),
      employeeCode: z.string().trim().max(32).optional(),
      status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).default("ACTIVE"),
      subjectIds: z.array(z.string().min(1)).max(100).default([]),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const subjectIds = [...new Set(parsed.data.subjectIds)];
  const subjects = await prisma.subject.findMany({
    where: { id: { in: subjectIds } },
    select: { id: true },
  });
  if (subjects.length !== subjectIds.length) {
    res.status(400).json({ error: "One or more selected subjects do not exist." });
    return;
  }
  const facultyRole = await prisma.role.findUnique({
    where: { code: "FACULTY" },
    select: { id: true },
  });
  if (!facultyRole) {
    res.status(503).json({ error: "Faculty role is not configured. Run the database seed first." });
    return;
  }

  const uniqueCode = randomBytes(6).toString("hex").toUpperCase();
  const faculty = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        userCode: `JKR-USR-${uniqueCode}`,
        name: parsed.data.name,
        mobile: parsed.data.mobile,
        email: parsed.data.email || null,
        passwordHash: hashPassword(parsed.data.password),
        roleId: facultyRole.id,
        status: parsed.data.status,
        facultyProfile: {
          create: {
            employeeCode: parsed.data.employeeCode?.trim() || `FAC-${uniqueCode}`,
          },
        },
      },
      select: { id: true, facultyProfile: { select: { id: true } } },
    });

    if (subjectIds.length) {
      await tx.facultySubject.createMany({
        data: subjectIds.map((subjectId) => ({ facultyId: createdUser.facultyProfile!.id, subjectId })),
      });
    }
    await tx.activityLog.create({
      data: {
        actorUserId: req.auth!.userId,
        action: "FACULTY_CREATED",
        entityType: "Faculty",
        entityId: createdUser.facultyProfile!.id,
      },
    });
    return tx.faculty.findUniqueOrThrow({
      where: { id: createdUser.facultyProfile!.id },
      include: {
        user: { select: { id: true, userCode: true, name: true, mobile: true, email: true, status: true } },
        facultySubjects: { include: { subject: { select: { id: true, name: true } } } },
        batchSubjects: { include: { batch: true, subject: true } },
        _count: { select: { schedules: true } },
      },
    });
  });

  const { facultySubjects, ...result } = faculty;
  res.status(201).json({ ...result, subjects: facultySubjects.map(({ subject }) => subject) });
});

managementRouter.patch("/faculty/:id", requirePermission("faculty:manage"), async (req: AuthedRequest, res) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(100).optional(),
      mobile: z.string().trim().regex(/^\+?[0-9()\-\s]{8,18}$/).optional(),
      email: z.string().trim().email().optional().or(z.literal("")),
      employeeCode: z.string().trim().max(32).optional(),
      status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
      subjectIds: z.array(z.string().min(1)).max(100).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const facultyId = String(req.params.id);
  const existing = await prisma.faculty.findUnique({
    where: { id: facultyId },
    select: { id: true, userId: true },
  });
  if (!existing) {
    res.status(404).json({ error: "Faculty member not found." });
    return;
  }

  const subjectIds = parsed.data.subjectIds ? [...new Set(parsed.data.subjectIds)] : undefined;
  if (subjectIds) {
    const subjects = await prisma.subject.findMany({
      where: { id: { in: subjectIds } },
      select: { id: true },
    });
    if (subjects.length !== subjectIds.length) {
      res.status(400).json({ error: "One or more selected subjects do not exist." });
      return;
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (parsed.data.name !== undefined || parsed.data.mobile !== undefined || parsed.data.email !== undefined || parsed.data.status !== undefined) {
      await tx.user.update({
        where: { id: existing.userId },
        data: {
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
          ...(parsed.data.mobile !== undefined ? { mobile: parsed.data.mobile } : {}),
          ...(parsed.data.email !== undefined ? { email: parsed.data.email || null } : {}),
          ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        },
      });
    }
    if (parsed.data.employeeCode !== undefined) {
      await tx.faculty.update({
        where: { id: facultyId },
        data: { employeeCode: parsed.data.employeeCode || null },
      });
    }
    if (subjectIds) {
      await tx.facultySubject.deleteMany({ where: { facultyId } });
      if (subjectIds.length) {
        await tx.facultySubject.createMany({
          data: subjectIds.map((subjectId) => ({ facultyId, subjectId })),
        });
      }
    }
    await tx.activityLog.create({
      data: {
        actorUserId: req.auth!.userId,
        action: "FACULTY_UPDATED",
        entityType: "Faculty",
        entityId: facultyId,
      },
    });
    return tx.faculty.findUnique({
      where: { id: facultyId },
      include: {
        user: { select: { id: true, userCode: true, name: true, mobile: true, email: true, status: true } },
        facultySubjects: { include: { subject: { select: { id: true, name: true } } } },
        batchSubjects: { include: { batch: true, subject: true } },
        _count: { select: { schedules: true } },
      },
    });
  });
  if (!updated) {
    res.status(404).json({ error: "Faculty member not found." });
    return;
  }
  const { facultySubjects, ...result } = updated;
  res.json({ ...result, subjects: facultySubjects.map(({ subject }) => subject) });
});

managementRouter.delete("/faculty/:id", requirePermission("faculty:manage"), async (req: AuthedRequest, res) => {
  const facultyId = String(req.params.id);
  const faculty = await prisma.faculty.findUnique({
    where: { id: facultyId },
    select: { id: true, userId: true, _count: { select: { schedules: true } } },
  });
  if (!faculty) {
    res.status(404).json({ error: "Faculty member not found." });
    return;
  }
  if (faculty._count.schedules > 0) {
    res.status(409).json({ error: "Reassign this faculty member's schedules before removing the profile." });
    return;
  }

  await prisma.$transaction([
    prisma.batchSubject.updateMany({ where: { facultyId }, data: { facultyId: null } }),
    prisma.faculty.delete({ where: { id: facultyId } }),
    prisma.user.update({ where: { id: faculty.userId }, data: { status: "INACTIVE" } }),
    prisma.activityLog.create({
      data: {
        actorUserId: req.auth!.userId,
        action: "FACULTY_REMOVED",
        entityType: "Faculty",
        entityId: facultyId,
      },
    }),
  ]);
  res.json({ ok: true });
});

// --- Students ---
managementRouter.get(
  "/students",
  requireAnyPermission("students:manage", "batches:manage"),
  async (_req, res) => {
  const students = await prisma.student.findMany({
    include: {
      user: {
        select: { id: true, userCode: true, name: true, mobile: true, email: true, status: true },
      },
      enrollments: { include: { batch: { select: { id: true, name: true, code: true } } } },
    },
    orderBy: { createdAt: "desc" },
    }
  );
  res.json(students);
});

// --- Study Materials ---
managementRouter.get("/study-materials", requirePermission("batches:manage"), async (req, res) => {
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
