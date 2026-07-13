import { AlertTriangle, Check, CircleAlert, Info, Minus } from "lucide-react";
import { ClauseVerdict, RiskLevel, RuleSeverity } from "../lib/types";

const RISK_STYLES: Record<RiskLevel, { label: string; className: string }> = {
  critical: { label: "Critical", className: "text-risk-critical border-risk-critical/40 bg-red-soft" },
  high: { label: "High", className: "text-risk-high border-risk-high/40 bg-red-soft/60" },
  medium: { label: "Medium", className: "text-risk-medium border-risk-medium/40 bg-warn-soft" },
  low: { label: "Low", className: "text-risk-low border-risk-low/40 bg-paper-2" },
  none: { label: "None", className: "text-risk-none border-risk-none/40 bg-good-soft" },
};

export function RiskBadge({ risk, compact }: { risk: RiskLevel; compact?: boolean }) {
  const style = RISK_STYLES[risk];
  return (
    <span
      className={`inline-flex items-center gap-1 border rounded-sm font-mono uppercase tracking-wider whitespace-nowrap ${
        compact ? "text-[9px] px-1.5 py-px" : "text-[10px] px-2 py-0.5"
      } ${style.className}`}
    >
      {risk === "critical" || risk === "high" ? (
        <AlertTriangle size={compact ? 9 : 10} />
      ) : risk === "medium" ? (
        <CircleAlert size={compact ? 9 : 10} />
      ) : risk === "none" ? (
        <Check size={compact ? 9 : 10} />
      ) : (
        <Minus size={compact ? 9 : 10} />
      )}
      {style.label}
    </span>
  );
}

const SEVERITY_STYLES: Record<RuleSeverity, string> = {
  critical: "text-risk-critical border-risk-critical/40 bg-red-soft",
  high: "text-risk-high border-risk-high/40 bg-red-soft/60",
  medium: "text-risk-medium border-risk-medium/40 bg-warn-soft",
  low: "text-risk-low border-risk-low/40 bg-paper-2",
};

export function SeverityBadge({ severity, compact }: { severity: RuleSeverity; compact?: boolean }) {
  return (
    <span
      className={`inline-flex items-center border rounded-sm font-mono uppercase tracking-wider whitespace-nowrap ${
        compact ? "text-[9px] px-1.5 py-px" : "text-[10px] px-2 py-0.5"
      } ${SEVERITY_STYLES[severity]}`}
    >
      {severity}
    </span>
  );
}

const VERDICT_META: Record<ClauseVerdict, { label: string; icon: React.ReactNode; className: string }> = {
  compliant: { label: "Compliant", icon: <Check size={11} />, className: "text-good" },
  needs_edit: { label: "Redlined", icon: <AlertTriangle size={11} />, className: "text-red" },
  non_standard: { label: "Flag for review", icon: <CircleAlert size={11} />, className: "text-warn" },
  info: { label: "Informational", icon: <Info size={11} />, className: "text-ink-3" },
};

export function VerdictLabel({ verdict }: { verdict: ClauseVerdict }) {
  const meta = VERDICT_META[verdict];
  return (
    <span className={`inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider ${meta.className}`}>
      {meta.icon}
      {meta.label}
    </span>
  );
}
