import { NextFunction, Request, Response } from "express";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_LIVE_REVIEWS_PER_WINDOW = 6;

const hits = new Map<string, number[]>();

/** Keeps a public demo from burning the LLM budget: N live reviews/IP/hour. */
export function liveReviewRateLimit(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip ?? "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);

  if (recent.length >= MAX_LIVE_REVIEWS_PER_WINDOW) {
    res.status(429).json({
      error: "Rate limit reached for live reviews — try again later or load the sample review.",
    });
    return;
  }

  recent.push(now);
  hits.set(ip, recent);
  next();
}
