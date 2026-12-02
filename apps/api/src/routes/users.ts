import { Router } from "express";
import { z } from "zod";
import { prisma } from "@jkrankers/db";
import { AuthedRequest, hashPassword, requireAuth, requirePermission } from "../lib/auth";
import { invalidateReadCache, withReadCache } from "../lib/readCache";

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.use((req, res, next) => {
  if (req.method !== "GET") {
    res.on("finish", () => {
      if (res.statusCode < 400) invalidateReadCache("users:");
    });
  }
  next();
});

usersRouter.get("/", requirePermission("users:read"), async (req, res) => {
  const search = String(req.query.search || "").trim();
  const roleCode = String(req.query.role || "").trim();
  const status = String(req.query.status || "").trim();
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
  const cacheKey = `users:list:${search}:${roleCode}:${status}:${page}:${limit}`;

  const payload = await withReadCache(cacheKey, 45_000, async () => {
    const where = {
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
              { mobile: { contains: search } },
              { userCode: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
      ...(roleCode ? { role: { code: roleCode } } : {}),
      ...(status ? { status: status as "ACTIVE" | "INACTIVE" | "SUSPENDED" } : {}),
    };

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { registeredAt: "desc" },
        select: {
          id: true,
          userCode: true,
          name: true,
          mobile: true,
          email: true,
          status: true,
          registeredAt: true,
          lastLoginAt: true,
          role: { select: { id: true, code: true, name: true } },
          facultyProfile: { select: { id: true, employeeCode: true, specialization: true } },
          studentProfile: { select: { id: true, rollNumber: true, targetExam: true } },
        },
      }),
    ]);

    return { data: users, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  });

  res.json(payload);
});

usersRouter.post("/", requirePermission("users:write"), async (req: AuthedRequest, res) => {
  const parsed = z
    .object({
      name: z.string().min(2),
      mobile: z.string().min(10),
      email: z.string().email().optional().or(z.literal("")),
      password: z.string().min(6).optional().or(z.literal("")),
      roleCode: z.string(),
      status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
      specialization: z.string().optional(),
      targetExam: z.string().optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const role = await prisma.role.findUnique({ where: { code: parsed.data.roleCode } });
  if (!role) {
    res.status(400).json({ error: "Invalid roleCode" });
    return;
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        { mobile: parsed.data.mobile },
        ...(parsed.data.email ? [{ email: parsed.data.email }] : []),
      ],
    },
    select: { id: true, mobile: true, email: true },
  });
  if (existing) {
    res.status(400).json({
      error:
        existing.mobile === parsed.data.mobile
          ? "A user with this mobile number already exists."
          : "A user with this email already exists.",
    });
    return;
  }

  const uniqueSuffix = `${Date.now().toString().slice(-5)}${Math.floor(10 + Math.random() * 89)}`;
  const user = await prisma.user.create({
    data: {
      userCode: `JKR-USR-${uniqueSuffix}`,
      name: parsed.data.name,
      mobile: parsed.data.mobile,
      email: parsed.data.email || null,
      passwordHash: parsed.data.password ? hashPassword(parsed.data.password) : null,
      roleId: role.id,
      status: parsed.data.status || "ACTIVE",
      ...(role.code === "FACULTY"
        ? {
            facultyProfile: {
              create: {
                employeeCode: `FAC-${uniqueSuffix}`,
                specialization: parsed.data.specialization || "General",
              },
            },
          }
        : {}),
      ...(role.code === "STUDENT"
        ? {
            studentProfile: {
              create: {
                rollNumber: `JKR-${new Date().getFullYear()}-${uniqueSuffix}`,
                targetExam: parsed.data.targetExam || null,
              },
            },
          }
        : {}),
    },
    include: { role: true, facultyProfile: true, studentProfile: true },
  });

  await prisma.activityLog.create({
    data: {
      actorUserId: req.auth!.userId,
      action: "USER_CREATED",
      entityType: "User",
      entityId: user.id,
      metadata: { roleCode: role.code },
    },
  });

  res.status(201).json(user);
});

usersRouter.patch("/:id", requirePermission("users:write"), async (req: AuthedRequest, res) => {
  const parsed = z
    .object({
      name: z.string().min(2).optional(),
      email: z.string().email().optional().or(z.literal("")),
      roleCode: z.string().optional(),
      status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  let roleId: string | undefined;
  if (parsed.data.roleCode) {
    const role = await prisma.role.findUnique({ where: { code: parsed.data.roleCode } });
    if (!role) {
      res.status(400).json({ error: "Invalid roleCode" });
      return;
    }
    roleId = role.id;
  }

  const user = await prisma.user.update({
    where: { id: String(req.params.id) },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.email !== undefined ? { email: parsed.data.email || null } : {}),
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(roleId ? { roleId } : {}),
    },
    include: { role: true },
  });

  res.json(user);
});

usersRouter.delete("/:id", requirePermission("users:write"), async (req: AuthedRequest, res) => {
  const userId = String(req.params.id);
  if (userId === req.auth!.userId) {
    res.status(400).json({ error: "You cannot delete your own account." });
    return;
  }

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, role: { select: { code: true } }, status: true },
    });
    if (!user) return { ok: false as const, error: "User not found.", status: 404 };

    if (user.role.code === "SUPER_ADMIN" && user.status === "ACTIVE") {
      const activeAdmins = await tx.user.count({
        where: { status: "ACTIVE", role: { code: "SUPER_ADMIN" } },
      });
      if (activeAdmins <= 1) {
        return { ok: false as const, error: "The last active super-admin cannot be deleted.", status: 409 };
      }
    }

    await tx.user.delete({ where: { id: userId } });
    await tx.activityLog.create({
      data: {
        actorUserId: req.auth!.userId,
        action: "USER_DELETED",
        entityType: "User",
        entityId: userId,
      },
    });
    return { ok: true as const };
  });

  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ ok: true });
});

usersRouter.get("/roles/all", requirePermission("roles:manage"), async (_req, res) => {
  const [roles, permissions] = await Promise.all([
    prisma.role.findMany({
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { users: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.permission.findMany({ orderBy: [{ module: "asc" }, { code: "asc" }] }),
  ]);

  res.json({ roles, permissions });
});

usersRouter.post("/roles", requirePermission("roles:manage"), async (req: AuthedRequest, res) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(80),
      code: z
        .string()
        .trim()
        .min(2)
        .max(64)
        .regex(/^[A-Za-z][A-Za-z0-9_-]*$/)
        .transform((value) => value.toUpperCase()),
      description: z.string().trim().max(500).optional(),
      permissionIds: z.array(z.string().min(1)).max(100).default([]),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const permissionIds = [...new Set(parsed.data.permissionIds)];
  const permissions = await prisma.permission.findMany({
    where: { id: { in: permissionIds } },
    select: { id: true },
  });
  if (permissions.length !== permissionIds.length) {
    res.status(400).json({ error: "One or more permissions do not exist." });
    return;
  }

  const role = await prisma.role.create({
    data: {
      name: parsed.data.name,
      code: parsed.data.code,
      description: parsed.data.description || null,
      isSystem: false,
      permissions: {
        create: permissionIds.map((permissionId) => ({
          permission: { connect: { id: permissionId } },
        })),
      },
    },
    include: {
      permissions: { include: { permission: true } },
      _count: { select: { users: true } },
    },
  });
  await prisma.activityLog.create({
    data: {
      actorUserId: req.auth!.userId,
      action: "ROLE_CREATED",
      entityType: "Role",
      entityId: role.id,
      metadata: { code: role.code },
    },
  });
  res.status(201).json(role);
});

usersRouter.delete("/roles/:roleId", requirePermission("roles:manage"), async (req: AuthedRequest, res) => {
  const roleId = String(req.params.roleId);
  const role = await prisma.role.findUnique({
    where: { id: roleId },
    select: { id: true, code: true, isSystem: true, _count: { select: { users: true } } },
  });
  if (!role) {
    res.status(404).json({ error: "Role not found." });
    return;
  }
  if (role.isSystem || role.code === "SUPER_ADMIN") {
    res.status(403).json({ error: "System roles cannot be deleted." });
    return;
  }
  if (role._count.users > 0) {
    res.status(409).json({ error: "Remove or reassign this role's users before deleting it." });
    return;
  }

  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId } }),
    prisma.role.delete({ where: { id: roleId } }),
    prisma.activityLog.create({
      data: {
        actorUserId: req.auth!.userId,
        action: "ROLE_DELETED",
        entityType: "Role",
        entityId: roleId,
        metadata: { code: role.code },
      },
    }),
  ]);
  res.json({ ok: true });
});

usersRouter.put("/roles/:roleId/permissions", requirePermission("roles:manage"), async (req: AuthedRequest, res) => {
  const parsed = z.object({ permissionIds: z.array(z.string()) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const roleId = String(req.params.roleId);
  const role = await prisma.role.findUnique({
    where: { id: roleId },
    select: { code: true },
  });
  if (!role) {
    res.status(404).json({ error: "Role not found." });
    return;
  }
  if (role.code === "SUPER_ADMIN") {
    res.status(403).json({ error: "Super-admin permissions cannot be changed." });
    return;
  }
  const permissionIds = [...new Set(parsed.data.permissionIds)];
  const permissions = await prisma.permission.findMany({
    where: { id: { in: permissionIds } },
    select: { id: true },
  });
  if (permissions.length !== permissionIds.length) {
    res.status(400).json({ error: "One or more permissions do not exist." });
    return;
  }
  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId } }),
    prisma.rolePermission.createMany({
      data: permissionIds.map((permissionId) => ({ roleId, permissionId })),
      skipDuplicates: true,
    }),
  ]);

  await prisma.activityLog.create({
    data: {
      actorUserId: req.auth!.userId,
      action: "ROLE_PERMISSIONS_UPDATED",
      entityType: "Role",
      entityId: roleId,
      metadata: { count: permissionIds.length },
    },
  });

  res.json({ success: true });
});
