import crypto from "crypto";
import jwt from "jsonwebtoken";
import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "@jkrankers/db";
import { getJwtSecret } from "./config";

const tokenPayloadSchema = z.object({
  userId: z.string().min(1),
  roleCode: z.string().min(1),
  permissions: z.array(z.string()),
});

export interface AuthPayload {
  userId: string;
  roleCode: string;
  permissions: string[];
}

export interface AuthedRequest extends Request {
  auth?: AuthPayload;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key || !/^[\da-f]{32}$/i.test(salt) || !/^[\da-f]{128}$/i.test(key)) {
    return false;
  }
  const expected = Buffer.from(key, "hex");
  const actual = crypto.scryptSync(password, salt, expected.length);
  return crypto.timingSafeEqual(expected, actual);
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: (process.env.JWT_EXPIRES_IN || "7d") as jwt.SignOptions["expiresIn"],
    algorithm: "HS256",
  });
}

export function verifyToken(token: string): AuthPayload {
  const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ["HS256"] });
  const parsed = tokenPayloadSchema.safeParse(decoded);
  if (!parsed.success) throw new Error("Invalid authentication token payload.");
  return parsed.data;
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing or invalid Authorization header" });
    return;
  }

  let decoded: AuthPayload;
  try {
    decoded = verifyToken(header.slice(7));
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    include: {
      role: {
        include: {
          permissions: { include: { permission: true } },
        },
      },
    },
  });

  if (!user || user.status !== "ACTIVE") {
    res.status(401).json({ error: "User account is inactive or not found" });
    return;
  }

  req.auth = {
    userId: user.id,
    roleCode: user.role.code,
    permissions: user.role.permissions.map((rp) => rp.permission.code),
  };
  next();
}

export function requirePermission(...required: string[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.auth) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (req.auth.roleCode === "SUPER_ADMIN") {
      next();
      return;
    }
    const hasAll = required.every((perm) => req.auth!.permissions.includes(perm));
    if (!hasAll) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }
    next();
  };
}

export function requireAnyPermission(...required: string[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.auth) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (
      req.auth.roleCode === "SUPER_ADMIN" ||
      required.some((permission) => req.auth!.permissions.includes(permission))
    ) {
      next();
      return;
    }
    res.status(403).json({ error: "Insufficient permissions" });
  };
}
