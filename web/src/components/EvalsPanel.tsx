import { ShieldCheck } from "lucide-react";
import { RiskLevel } from "../lib/types";
import { useApp } from "../store";

const RISK_ORDER: RiskLevel[] = ["critical", "high", "medium", "low", "none"];
const RISK_COLORS: Record<RiskLevel, string> = {
  critical: "var(--color-risk-critical)",
  high: "var(--color-risk-high)",
  medium: "var(--color-risk-medium)",
  low: "var(--color-risk-low)",
  none: "var(--color-risk-none)",
};

export function EvalsPanel() {
  const run = useApp((s) => s.run);

  if (!run?.evals) {
    return (
      <p className="text-ink-3 py-16 text-center">
        Grounding evals are computed when the review completes.
      </p>
    );
  }
  const { evals } = run;
  const maxCount = Math.max(...RISK_ORDER.map((level) => evals.riskCounts[level] ?? 0), 1);

  return (
    <div className="max-w-4xl">
      <div className="flex items-start gap-3 mb-6 max-w-2xl">
        <ShieldCheck size={18} className="text-good shrink-0 mt-1" />
        <p className="text-ink-2 leading-relaxed text-sm">
          Every proposed edit passes through deterministic checks after the model runs: citations
          must resolve to real playbook rules, and edits must genuinely change the clause they
          claim to rewrite. The numbers below are computed from those checks — not self-reported
          by the model.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-8">
        <StatTile
          label="Citation coverage"
          value={percent(evals.citationCoverage)}
          hint="Edits carrying ≥1 valid rule citation"
        />
        <StatTile
          label="Citation validity"
          value={percent(evals.citationValidity)}
          hint="Cited rule ids that exist in the playbook"
        />
        <StatTile
          label="Anchor rate"
          value={percent(evals.anchorRate)}
          hint="Edits that genuinely change their clause"
        />
        <StatTile label="Clauses reviewed" value={String(evals.totalClauses)} />
        <StatTile label="Redlines proposed" value={String(evals.editsProposed)} />
        <StatTile label="Missing provisions" value={String(evals.gapsFound)} />
      </div>

      <section className="mb-8">
        <h3 className="font-mono text-[10px] uppercase tracking-widest text-ink-3 mb-3">
          Risk distribution
        </h3>
        <div className="space-y-2 max-w-lg">
          {RISK_ORDER.map((level) => {
            const count = evals.riskCounts[level] ?? 0;
            return (
              <div key={level} className="grid grid-cols-[70px_1fr_28px] items-center gap-3">
                <span className="font-mono text-[10px] uppercase tracking-wider text-ink-2">
                  {level}
                </span>
                <div className="h-4 bg-paper-2 rounded-sm overflow-hidden">
                  <div
                    className="h-full rounded-sm transition-all duration-700"
                    style={{
                      width: `${(count / maxCount) * 100}%`,
                      background: RISK_COLORS[level],
                      minWidth: count > 0 ? "6px" : 0,
                    }}
                  />
                </div>
                <span className="font-mono text-xs text-ink-2 text-right">{count}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className="font-mono text-[10px] uppercase tracking-widest text-ink-3 mb-3">
          Grounding flags {evals.flags.length === 0 && "— none raised"}
        </h3>
        {evals.flags.length > 0 ? (
          <ul className="space-y-1.5 text-sm text-ink-2 border border-warn/40 bg-warn-soft rounded-sm px-4 py-3 max-w-2xl">
            {evals.flags.map((flag) => (
              <li key={flag}>{flag}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-2 border border-good/30 bg-good-soft rounded-sm px-4 py-3 max-w-2xl">
            Every citation resolved to a real rule and every edit was anchored to its clause.
          </p>
        )}
        <p className="mt-6 font-mono text-[10px] uppercase tracking-widest text-ink-3">
          Run model: {run.model ?? "—"}
          {run.isSample && " · pre-computed sample (checks still run for real)"}
        </p>
      </section>
    </div>
  );
}

function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="border border-line bg-surface rounded-sm px-4 py-4">
      <p className="font-display font-semibold text-3xl leading-none">{value}</p>
      <p className="mt-2 text-[13px] text-ink-2 leading-tight">{label}</p>
      {hint && <p className="mt-1 text-[11px] text-ink-3 leading-tight">{hint}</p>}
    </div>
  );
}

function percent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}
