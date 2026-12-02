import "dotenv/config";
import "express-async-errors";
import http from "http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { prisma } from "@jkrankers/db";
import { initRealtime } from "./lib/realtime";
import { apiErrorHandler } from "./lib/errors";
import { getAllowedOrigins, useLocalJsonDb, validateRuntimeConfig } from "./lib/config";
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
validateRuntimeConfig();
const allowedOrigins = getAllowedOrigins();

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      const isVercelPreview = Boolean(origin && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin));
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        isVercelPreview ||
        (process.env.NODE_ENV !== "production" && origin === "null")
      ) {
        callback(null, true);
        return;
      }
      callback(new Error("CORS origin is not allowed."));
    },
  })
);
app.use(express.json({ limit: "10mb" }));

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many authentication attempts. Try again later." },
});
app.use("/api/auth/login", authRateLimit);
app.use("/api/auth/otp", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many OTP requests. Try again later." },
}));

app.get("/health/live", (_req, res) => {
  res.json({
    service: "JK Rankers API",
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

app.get("/health", async (_req, res) => {
  if (!useLocalJsonDb) await prisma.$queryRaw`SELECT 1`;
  res.json({
    service: "JK Rankers API",
    status: "ok",
    mode: useLocalJsonDb ? "local-json-db" : "postgres-prisma",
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

app.use((_req, res) => {
  res.status(404).json({ error: "Route not found." });
});
app.use(apiErrorHandler);

const port = Number(process.env.API_PORT || 4000);
const server = http.createServer(app);
initRealtime(server, allowedOrigins);

server.listen(port, () => {
  console.log(`JK Rankers API & Realtime server listening on http://localhost:${port}`);
  if (!useLocalJsonDb) {
    prisma.$connect().catch((err) => {
      console.error("Prisma warm-up failed:", err instanceof Error ? err.message : err);
    });
  }
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  });
}
