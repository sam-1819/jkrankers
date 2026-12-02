import { Prisma } from "@jkrankers/db";
import { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
  }
}

export const apiErrorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({ error: error.flatten() });
    return;
  }

  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      res.status(409).json({ error: "A record with these details already exists." });
      return;
    }
    if (error.code === "P2025") {
      res.status(404).json({ error: "The requested record was not found." });
      return;
    }
    if (error.code === "P2003") {
      res.status(409).json({ error: "The record is still referenced by related data." });
      return;
    }
  }

  if (error instanceof Error && error.message === "CORS origin is not allowed.") {
    res.status(403).json({ error: "Origin is not allowed." });
    return;
  }

  if (error instanceof SyntaxError && "body" in error) {
    res.status(400).json({ error: "Request body contains invalid JSON." });
    return;
  }

  console.error("Unhandled API error:", error);
  res.status(500).json({ error: "An unexpected server error occurred." });
};
