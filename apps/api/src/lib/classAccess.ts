import { prisma } from "@jkrankers/db";
import { AuthPayload } from "./auth";
import { HttpError } from "./errors";

export async function requireClassAccess(auth: AuthPayload, classId: string) {
  const session = await prisma.classSession.findUnique({
    where: { id: classId },
    select: {
      id: true,
      schedule: { select: { batchId: true, facultyId: true } },
    },
  });

  if (!session) throw new HttpError(404, "Class session not found.");

  if (auth.roleCode === "STUDENT") {
    const student = await prisma.student.findUnique({
      where: { userId: auth.userId },
      select: { id: true },
    });
    if (!student) throw new HttpError(403, "Student profile required.");

    const enrollment = await prisma.enrollment.findUnique({
      where: { studentId_batchId: { studentId: student.id, batchId: session.schedule.batchId } },
      select: { status: true, expiresAt: true },
    });
    if (
      enrollment?.status !== "ACTIVE" ||
      (enrollment.expiresAt !== null && enrollment.expiresAt < new Date())
    ) {
      throw new HttpError(403, "An active enrollment is required to access this class.");
    }
    return session;
  }

  if (auth.roleCode === "FACULTY") {
    const faculty = await prisma.faculty.findUnique({
      where: { userId: auth.userId },
      select: { id: true },
    });
    if (!faculty || faculty.id !== session.schedule.facultyId) {
      throw new HttpError(403, "This class is not assigned to your faculty account.");
    }
    return session;
  }

  if (auth.roleCode !== "SUPER_ADMIN" && !auth.permissions.includes("classes:manage")) {
    throw new HttpError(403, "You do not have access to this class.");
  }

  return session;
}

export function requirePermissionForClass(auth: AuthPayload, permission: string): void {
  if (auth.roleCode !== "SUPER_ADMIN" && !auth.permissions.includes(permission)) {
    throw new HttpError(403, "Insufficient permissions.");
  }
}
