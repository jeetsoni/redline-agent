import { NextFunction, Request, Response } from "express";

export function errorMiddleware(
  error: Error & { statusCode?: number },
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const status = error.statusCode ?? 500;
  if (status >= 500) {
    console.error("[error]", error);
  }
  res.status(status).json({ error: error.message ?? "Internal server error" });
}
