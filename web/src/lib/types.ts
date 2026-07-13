export type RuleSeverity = "low" | "medium" | "high" | "critical";
export type RiskLevel = "none" | "low" | "medium" | "high" | "critical";
export type ClauseVerdict = "compliant" | "needs_edit" | "non_standard" | "info";
export type ReviewStatus = "queued" | "running" | "completed" | "failed";

export interface Rule {
  id: string;
  category: string;
  title: string;
  severity: RuleSeverity;
  requirement: string;
  fallback?: string;
  mustExist?: boolean;
}

export interface Playbook {
  id: string;
  name: string;
  description: string;
  perspective: string;
  rules: Rule[];
}

export interface Clause {
  index: number;
  heading: string | null;
  text: string;
}

export interface Contract {
  id: string;
  title: string;
  sourceType: "docx" | "text" | "sample";
  clauses: Clause[];
}

export interface ProposedEdit {
  revisedText: string;
  rationale: string;
  citations: string[];
}

export interface GroundingReport {
  citationsValid: boolean;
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
  suggestedClauseText: string;
}

export interface EvalReport {
  totalClauses: number;
  editsProposed: number;
  gapsFound: number;
  citationCoverage: number;
  citationValidity: number;
  anchorRate: number;
  riskCounts: Record<RiskLevel, number>;
  flags: string[];
}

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
}

export interface Bootstrap {
  playbook: Playbook;
  sampleContractId: string;
  sampleRunId: string;
  llm: { configured: boolean; modelId: string | null };
}

export type ReviewEvent =
  | { type: "status"; runId: string; status: ReviewStatus; error?: string }
  | { type: "clause"; runId: string; review: ClauseReview; done: number; total: number }
  | { type: "gaps"; runId: string; gaps: GapFinding[] }
  | { type: "evals"; runId: string; evals: EvalReport };
