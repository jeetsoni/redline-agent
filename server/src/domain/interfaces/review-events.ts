import { ClauseReview, EvalReport, GapFinding, ReviewStatus } from "../entities/review";

export type ReviewEvent =
  | { type: "status"; runId: string; status: ReviewStatus; error?: string }
  | { type: "clause"; runId: string; review: ClauseReview; done: number; total: number }
  | { type: "gaps"; runId: string; gaps: GapFinding[] }
  | { type: "evals"; runId: string; evals: EvalReport };

export interface ReviewEventBus {
  publish(event: ReviewEvent): void;
  subscribe(runId: string, listener: (event: ReviewEvent) => void): () => void;
}
