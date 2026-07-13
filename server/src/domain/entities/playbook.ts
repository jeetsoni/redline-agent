export type RuleSeverity = "low" | "medium" | "high" | "critical";

export interface Rule {
  /** Stable identifier cited by the model, e.g. "CONF-01". */
  id: string;
  category: string;
  title: string;
  severity: RuleSeverity;
  /** The position we require, written as an instruction the reviewer applies. */
  requirement: string;
  /** Acceptable compromise if the counterparty pushes back. */
  fallback?: string;
  /** When true, the contract must contain a clause satisfying this rule (drives gap analysis). */
  mustExist?: boolean;
}

export interface Playbook {
  id: string;
  name: string;
  description: string;
  perspective: string;
  rules: Rule[];
  createdAt: Date;
}

export function findRule(playbook: Playbook, ruleId: string): Rule | undefined {
  return playbook.rules.find((r) => r.id === ruleId);
}
