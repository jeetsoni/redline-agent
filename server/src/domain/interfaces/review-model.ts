import { Clause } from "../entities/contract";
import { Playbook, Rule } from "../entities/playbook";
import { ClauseReview, GapFinding } from "../entities/review";

/** What the model returns for one clause, before deterministic grounding checks. */
export type ClauseReviewDraft = Omit<ClauseReview, "grounding" | "clauseIndex">;

export interface ReviewContext {
  contractTitle: string;
  playbook: Playbook;
}

/**
 * Port for the LLM that performs the review. Implementations must return
 * structured, schema-validated data — never free text.
 */
export interface ReviewModel {
  readonly modelId: string;
  reviewClause(clause: Clause, context: ReviewContext): Promise<ClauseReviewDraft>;
  findGaps(
    clauses: Clause[],
    mustExistRules: Rule[],
    context: ReviewContext
  ): Promise<GapFinding[]>;
}
