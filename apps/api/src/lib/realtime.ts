import { Server as HttpServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import { WS_EVENTS } from "@jkrankers/shared";
import { prisma } from "@jkrankers/db";
import { AuthPayload, verifyToken } from "./auth";
import { requireClassAccess } from "./classAccess";
import { HttpError } from "./errors";

let io: SocketIOServer | null = null;

export function initRealtime(httpServer: HttpServer, allowedOrigins: string[]) {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
    },
  });

  io.use(async (socket, next) => {
    const authToken = socket.handshake.auth?.token;
    const authorization = socket.handshake.headers.authorization;
    const token =
      typeof authToken === "string"
        ? authToken
        : authorization?.startsWith("Bearer ")
          ? authorization.slice(7)
          : null;

    if (!token) {
      next(new Error("Authentication required."));
      return;
    }

    try {
      const decoded = verifyToken(token);
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        include: {
          role: { include: { permissions: { include: { permission: true } } } },
        },
      });
      if (!user || user.status !== "ACTIVE") {
        next(new Error("User account is inactive or not found."));
        return;
      }
      socket.data.auth = {
        userId: user.id,
        roleCode: user.role.code,
        permissions: user.role.permissions.map((item) => item.permission.code),
      } satisfies AuthPayload;
      next();
    } catch (error) {
      console.error("Socket authentication failed:", error);
      next(new Error("Authentication service unavailable."));
    }
  });

  io.on("connection", (socket) => {
    socket.on(WS_EVENTS.JOIN_CLASS, async (classId: unknown, acknowledge?: (result: { ok: boolean; error?: string }) => void) => {
      if (typeof classId !== "string" || classId.length === 0 || classId.length > 128) {
        acknowledge?.({ ok: false, error: "Invalid class id." });
        return;
      }

      try {
        await requireClassAccess(socket.data.auth as AuthPayload, classId);
        socket.join(`class:${classId}`);
        acknowledge?.({ ok: true });
      } catch (error) {
        if (error instanceof HttpError) {
          acknowledge?.({ ok: false, error: error.message });
          return;
        }
        console.error("Class room authorization failed:", error);
        acknowledge?.({ ok: false, error: "Could not join this class." });
      }
    });

    socket.on(WS_EVENTS.LEAVE_CLASS, (classId: unknown) => {
      if (typeof classId === "string" && classId.length > 0 && classId.length <= 128) {
        socket.leave(`class:${classId}`);
      }
    });
  });

  return io;
}

export function emitToClass(classId: string, event: string, payload: unknown) {
  if (!io) return;
  io.to(`class:${classId}`).emit(event, payload);
}
