import { Server as HttpServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import { WS_EVENTS } from "@jkrankers/shared";

let io: SocketIOServer | null = null;

export function initRealtime(httpServer: HttpServer) {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    socket.on(WS_EVENTS.JOIN_CLASS, (classId: string) => {
      if (classId) {
        socket.join(`class:${classId}`);
      }
    });

    socket.on(WS_EVENTS.LEAVE_CLASS, (classId: string) => {
      if (classId) {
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
