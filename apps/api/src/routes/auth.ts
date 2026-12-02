import { Router } from "express";
import { z } from "zod";
import { prisma } from "@jkrankers/db";
import { AuthedRequest, hashPassword, requireAuth, signToken, verifyPassword } from "../lib/auth";

export const authRouter = Router();

// Development-only OTP state; production requests fail until delivery is configured.
const otpStore = new Map<string, { code: string; expiresAt: number }>();

authRouter.post("/login", async (req, res) => {
  const parsed = z
    .object({
      identifier: z.string().min(3), // email or mobile
      password: z.string().min(4),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: parsed.data.identifier }, { mobile: parsed.data.identifier }],
    },
    include: {
      role: { include: { permissions: { include: { permission: true } } } },
      facultyProfile: true,
      studentProfile: true,
    },
  });

  if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  if (user.status !== "ACTIVE") {
    res.status(403).json({ error: "Account is not active" });
    return;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const permissions = user.role.permissions.map((rp) => rp.permission.code);
  const token = signToken({ userId: user.id, roleCode: user.role.code, permissions });

  res.json({
    token,
    user: {
      id: user.id,
      userCode: user.userCode,
      name: user.name,
      mobile: user.mobile,
      email: user.email,
      role: { code: user.role.code, name: user.role.name },
      permissions,
      facultyProfile: user.facultyProfile,
      studentProfile: user.studentProfile,
    },
  });
});

authRouter.post("/otp/request", async (req, res) => {
  const parsed = z.object({ mobile: z.string().min(6).max(18) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Valid mobile number is required" });
    return;
  }

  if (process.env.NODE_ENV === "production") {
    res.status(503).json({ error: "OTP delivery is not configured. Contact the administrator." });
    return;
  }

  otpStore.set(parsed.data.mobile, {
    code: "1234",
    expiresAt: Date.now() + 5 * 60 * 1000,
  });

  res.json({
    message: "Development OTP is ready.",
    devOtp: "1234",
  });
});

authRouter.post("/otp/verify", async (req, res) => {
  const parsed = z
    .object({
      mobile: z.string().min(6).max(18),
      otp: z.string().length(4),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const record = otpStore.get(parsed.data.mobile);
  if (!record || record.expiresAt < Date.now() || record.code !== parsed.data.otp) {
    res.status(401).json({ error: "Invalid or expired OTP" });
    return;
  }
  otpStore.delete(parsed.data.mobile);

  let user = await prisma.user.findUnique({
    where: { mobile: parsed.data.mobile },
    include: {
      role: { include: { permissions: { include: { permission: true } } } },
      studentProfile: true,
    },
  });

  if (!user) {
    const studentRole = await prisma.role.findUniqueOrThrow({ where: { code: "STUDENT" } });
    const count = await prisma.user.count();
    user = await prisma.user.create({
      data: {
        userCode: `JKR-USR-${String(count + 1).padStart(4, "0")}`,
        name: `Student ${parsed.data.mobile.slice(-4)}`,
        mobile: parsed.data.mobile,
        roleId: studentRole.id,
        studentProfile: {
          create: {
            rollNumber: `JKR-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`,
          },
        },
      },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        studentProfile: true,
      },
    });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const permissions = user.role.permissions.map((rp) => rp.permission.code);
  const token = signToken({ userId: user.id, roleCode: user.role.code, permissions });

  res.json({
    token,
    user: {
      id: user.id,
      userCode: user.userCode,
      name: user.name,
      mobile: user.mobile,
      email: user.email,
      role: { code: user.role.code, name: user.role.name },
      permissions,
      studentProfile: user.studentProfile,
    },
  });
});

authRouter.get("/me", requireAuth, async (req: AuthedRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    include: {
      role: { include: { permissions: { include: { permission: true } } } },
      facultyProfile: true,
      studentProfile: true,
    },
  });

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    id: user.id,
    userCode: user.userCode,
    name: user.name,
    mobile: user.mobile,
    email: user.email,
    avatarUrl: user.avatarUrl,
    status: user.status,
    registeredAt: user.registeredAt,
    lastLoginAt: user.lastLoginAt,
    role: { id: user.role.id, code: user.role.code, name: user.role.name },
    permissions: user.role.permissions.map((rp) => rp.permission.code),
    facultyProfile: user.facultyProfile,
    studentProfile: user.studentProfile,
  });
});

authRouter.patch("/me", requireAuth, async (req: AuthedRequest, res) => {
  const parsed = z
    .object({
      name: z.string().min(2).optional(),
      email: z.string().email().optional(),
      password: z.string().min(6).optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const updated = await prisma.user.update({
    where: { id: req.auth!.userId },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.email ? { email: parsed.data.email } : {}),
      ...(parsed.data.password ? { passwordHash: hashPassword(parsed.data.password) } : {}),
    },
    select: {
      id: true,
      userCode: true,
      name: true,
      mobile: true,
      email: true,
      status: true,
    },
  });

  res.json(updated);
});
