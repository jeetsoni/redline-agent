import { ClauseReview, EvalReport, GapFinding, RiskLevel } from "../entities/review";

const RISK_LEVELS: RiskLevel[] = ["none", "low", "medium", "high", "critical"];

/**
 * Aggregates the grounding checks into the run-level report shown in the
 * Evals tab: how grounded, anchored, and citable the review actually is.
 */
export function computeEvalReport(reviews: ClauseReview[], gaps: GapFinding[]): EvalReport {
  const edits = reviews.filter((r) => r.edit !== null);

  const citedTotal = reviews.reduce(
    (sum, r) => sum + new Set([...(r.edit?.citations ?? []), ...r.matchedRuleIds]).size,
    0
  );
  const invalidCitations = reviews
    .flatMap((r) => r.grounding.flags)
    .filter((f) => f.startsWith("cites unknown")).length;

  const editsWithValidCitation = edits.filter(
    (r) => (r.edit?.citations.length ?? 0) > 0 && r.grounding.citationsValid
  ).length;
  const anchoredEdits = edits.filter((r) => r.grounding.anchored).length;

  const riskCounts = Object.fromEntries(RISK_LEVELS.map((level) => [level, 0])) as Record<
    RiskLevel,
    number
  >;
  for (const review of reviews) riskCounts[review.risk] += 1;

  return {
    totalClauses: reviews.length,
    editsProposed: edits.length,
    gapsFound: gaps.length,
    citationCoverage: edits.length === 0 ? 1 : editsWithValidCitation / edits.length,
    citationValidity: citedTotal === 0 ? 1 : (citedTotal - invalidCitations) / citedTotal,
    anchorRate: edits.length === 0 ? 1 : anchoredEdits / edits.length,
    riskCounts,
    flags: reviews.flatMap((r) =>
      r.grounding.flags.map((flag) => `clause ${r.clauseIndex + 1}: ${flag}`)
    ),
  };
}
