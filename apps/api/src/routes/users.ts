import { Router } from "express";
import { z } from "zod";
import { prisma } from "@jkrankers/db";
import { AuthedRequest, hashPassword, requireAuth, requirePermission } from "../lib/auth";

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get("/", requirePermission("users:read"), async (req, res) => {
  const search = String(req.query.search || "").trim();
  const roleCode = String(req.query.role || "").trim();
  const status = String(req.query.status || "").trim();
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));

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

  res.json({ data: users, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } });
});

usersRouter.post("/", requirePermission("users:write"), async (req: AuthedRequest, res) => {
  const parsed = z
    .object({
      name: z.string().min(2),
      mobile: z.string().min(10),
      email: z.string().email().optional().or(z.literal("")),
      password: z.string().min(6).optional(),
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

  const count = await prisma.user.count();
  const user = await prisma.user.create({
    data: {
      userCode: `JKR-USR-${String(count + 1).padStart(4, "0")}`,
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
                employeeCode: `FAC-${String(count + 1).padStart(3, "0")}`,
                specialization: parsed.data.specialization || "General",
              },
            },
          }
        : {}),
      ...(role.code === "STUDENT"
        ? {
            studentProfile: {
              create: {
                rollNumber: `JKR-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`,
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

usersRouter.put("/roles/:roleId/permissions", requirePermission("roles:manage"), async (req: AuthedRequest, res) => {
  const parsed = z.object({ permissionIds: z.array(z.string()) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const roleId = String(req.params.roleId);
  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId } }),
    prisma.rolePermission.createMany({
      data: parsed.data.permissionIds.map((permissionId) => ({ roleId, permissionId })),
      skipDuplicates: true,
    }),
  ]);

  await prisma.activityLog.create({
    data: {
      actorUserId: req.auth!.userId,
      action: "ROLE_PERMISSIONS_UPDATED",
      entityType: "Role",
      entityId: roleId,
      metadata: { count: parsed.data.permissionIds.length },
    },
  });

  res.json({ success: true });
});
