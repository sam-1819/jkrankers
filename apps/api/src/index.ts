import "dotenv/config";
import http from "http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { initRealtime } from "./lib/realtime";
import { authRouter } from "./routes/auth";
import { usersRouter } from "./routes/users";
import { managementRouter } from "./routes/management";
import { secureLiveRouter } from "./routes/secureLive";
import { secureVideosRouter } from "./routes/secureVideos";
import { schedulesRouter } from "./routes/schedules";
import { classesRouter } from "./routes/classes";
import { adminOpsRouter } from "./routes/adminOps";
import { bannersRouter } from "./routes/banners";
import { studentRouter } from "./routes/student";
import { localDevRouter } from "./routes/localDev";

const app = express();
app.use(helmet());
app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "10mb" }));

const useLocalJsonDb = !process.env.DATABASE_URL;

app.get("/health", (_req, res) => {
  res.json({
    service: "JK Rankers API",
    status: "ok",
    mode: useLocalJsonDb ? "local-json-db" : "postgres-prisma",
    region: process.env.AWS_REGION || "ap-south-1",
    timestamp: new Date().toISOString(),
  });
});

if (useLocalJsonDb) {
  app.use("/api", localDevRouter);
} else {
  app.use("/api/auth", authRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/management", managementRouter);
  app.use("/api/secure-live", secureLiveRouter);
  app.use("/api/secure-videos", secureVideosRouter);
  app.use("/api/schedules", schedulesRouter);
  app.use("/api/classes", classesRouter);
  app.use("/api/admin", adminOpsRouter);
  app.use("/api/banners", bannersRouter);
  app.use("/api/student", studentRouter);
}

const port = Number(process.env.API_PORT || 4000);
const server = http.createServer(app);
initRealtime(server);

server.listen(port, () => {
  console.log(`JK Rankers API & Realtime server listening on http://localhost:${port}`);
});
