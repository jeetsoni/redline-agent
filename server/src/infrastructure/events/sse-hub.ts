import { ReviewEvent, ReviewEventBus } from "../../domain/interfaces/review-events";

/**
 * In-process pub/sub backing the SSE endpoint. Single-node by design for the
 * demo; the port makes swapping in Redis pub/sub a one-file change.
 */
export class SseHub implements ReviewEventBus {
  private listeners = new Map<string, Set<(event: ReviewEvent) => void>>();

  publish(event: ReviewEvent): void {
    this.listeners.get(event.runId)?.forEach((listener) => {
      try {
        listener(event);
      } catch {
        // A broken subscriber must never take down the pipeline.
      }
    });
  }

  subscribe(runId: string, listener: (event: ReviewEvent) => void): () => void {
    if (!this.listeners.has(runId)) this.listeners.set(runId, new Set());
    this.listeners.get(runId)!.add(listener);
    return () => {
      const set = this.listeners.get(runId);
      set?.delete(listener);
      if (set && set.size === 0) this.listeners.delete(runId);
    };
  }
}
