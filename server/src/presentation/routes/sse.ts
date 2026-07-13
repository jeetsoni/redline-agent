import { Request, Response } from "express";
import { ReviewEvent } from "../../domain/interfaces/review-events";
import type { ApiDeps } from "./api";

const HEARTBEAT_MS = 25_000;

/**
 * SSE endpoint with replay: on connect, everything already persisted is sent
 * first, then live events stream in — a refreshed browser never loses progress.
 */
export async function sseHandler(req: Request, res: Response, deps: ApiDeps): Promise<void> {
  const runId = req.params.id;
  const run = await deps.reviews.findById(runId);
  if (!run) {
    res.status(404).json({ error: "Review not found" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const send = (event: ReviewEvent) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  // Replay persisted state.
  send({ type: "status", runId, status: run.status, error: run.error ?? undefined });
  run.clauseReviews.forEach((review, i) => {
    send({
      type: "clause",
      runId,
      review,
      done: i + 1,
      total: run.status === "completed" ? run.clauseReviews.length : Number.NaN,
    });
  });
  if (run.gaps.length > 0 || run.status === "completed") {
    send({ type: "gaps", runId, gaps: run.gaps });
  }
  if (run.evals) send({ type: "evals", runId, evals: run.evals });

  if (run.status === "completed" || run.status === "failed") {
    res.end();
    return;
  }

  const unsubscribe = deps.events.subscribe(runId, (event) => {
    send(event);
    if (event.type === "status" && (event.status === "completed" || event.status === "failed")) {
      cleanup();
      res.end();
    }
  });

  const heartbeat = setInterval(() => res.write(": ping\n\n"), HEARTBEAT_MS);

  const cleanup = () => {
    clearInterval(heartbeat);
    unsubscribe();
  };
  req.on("close", cleanup);
}
