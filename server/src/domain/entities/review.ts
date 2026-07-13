import { RuleSeverity } from "./playbook";

export type RiskLevel = "none" | "low" | "medium" | "high" | "critical";
export type ClauseVerdict = "compliant" | "needs_edit" | "non_standard" | "info";

export interface ProposedEdit {
  /** Full replacement text for the clause body. */
  revisedText: string;
  rationale: string;
  /** Rule ids from the playbook that justify this edit. */
  citations: string[];
}

/** Result of deterministic post-hoc checks on a model-proposed review. */
export interface GroundingReport {
  /** Every cited rule id exists in the playbook. */
  citationsValid: boolean;
  /** Edit is anchored: the clause it rewrites genuinely exists and differs meaningfully. */
  anchored: boolean;
  flags: string[];
}

export interface ClauseReview {
  clauseIndex: number;
  classification: string;
  matchedRuleIds: string[];
  verdict: ClauseVerdict;
  risk: RiskLevel;
  riskRationale: string;
  edit: ProposedEdit | null;
  grounding: GroundingReport;
}

export interface GapFinding {
  ruleId: string;
  title: string;
  severity: RuleSeverity;
  note: string;
  /** Ready-to-insert clause text satisfying the missing requirement. */
  suggestedClauseText: string;
}

export interface EvalReport {
  totalClauses: number;
  editsProposed: number;
  gapsFound: number;
  /** Fraction of proposed edits carrying at least one valid rule citation. */
  citationCoverage: number;
  /** Fraction of all cited rule ids that resolve to real playbook rules. */
  citationValidity: number;
  /** Fraction of proposed edits that pass the anchoring check. */
  anchorRate: number;
  riskCounts: Record<RiskLevel, number>;
  flags: string[];
}

export type ReviewStatus = "queued" | "running" | "completed" | "failed";

export interface ReviewRun {
  id: string;
  contractId: string;
  playbookId: string;
  status: ReviewStatus;
  isSample: boolean;
  clauseReviews: ClauseReview[];
  gaps: GapFinding[];
  evals: EvalReport | null;
  model: string | null;
  error: string | null;
  createdAt: Date;
  finishedAt: Date | null;
}
