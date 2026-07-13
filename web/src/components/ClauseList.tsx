import { useApp } from "../store";
import { RiskBadge, VerdictLabel } from "./badges";

export function ClauseList() {
  const contract = useApp((s) => s.contract);
  const run = useApp((s) => s.run);
  const selected = useApp((s) => s.selectedClause);
  const selectClause = useApp((s) => s.selectClause);

  if (!contract) return null;

  return (
    <div className="lg:overflow-y-auto lg:max-h-[calc(100vh-190px)] pr-1">
      <ol className="space-y-2">
        {contract.clauses.map((clause) => {
          const review = run?.reviews.find((r) => r.clauseIndex === clause.index);
          const pending = run && !review && run.status !== "failed" && !run.isSample;
          const active = selected === clause.index;

          return (
            <li key={clause.index}>
              <button
                onClick={() => selectClause(clause.index)}
                className={`w-full text-left border rounded-sm px-4 py-3 transition-all ${
                  active
                    ? "border-ink bg-surface shadow-[3px_3px_0_0_var(--color-line-2)]"
                    : "border-line bg-surface/60 hover:border-ink-3"
                } ${review ? "rise-in" : ""}`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-[10px] text-ink-3 tracking-wider uppercase">
                    Clause {clause.index + 1}
                  </span>
                  {review ? (
                    <RiskBadge risk={review.risk} compact />
                  ) : pending ? (
                    <span className="shimmer h-4 w-14 rounded-sm" aria-label="Reviewing…" />
                  ) : null}
                </div>
                <p className="font-medium leading-snug text-[15px]">
                  {review?.classification ?? clause.heading ?? excerpt(clause.text, 46)}
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="text-ink-3 text-xs truncate">{excerpt(clause.text, 60)}</span>
                  {review && <VerdictLabel verdict={review.verdict} />}
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function excerpt(text: string, length: number): string {
  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;
}
