import { BookMarked, Check, ShieldAlert } from "lucide-react";
import { useApp } from "../store";
import { wordDiff } from "../lib/wordDiff";
import { RiskBadge, VerdictLabel } from "./badges";

export function ClauseDetail() {
  const contract = useApp((s) => s.contract);
  const run = useApp((s) => s.run);
  const selected = useApp((s) => s.selectedClause);
  const boot = useApp((s) => s.boot);

  const clause = contract?.clauses.find((c) => c.index === selected);
  if (!clause) {
    return <EmptyDetail />;
  }
  const review = run?.reviews.find((r) => r.clauseIndex === selected) ?? null;
  const rules = new Map((boot?.playbook.rules ?? []).map((r) => [r.id, r]));

  return (
    <article className="border border-line bg-surface rounded-sm lg:overflow-y-auto lg:max-h-[calc(100vh-190px)]">
      <header className="px-6 pt-5 pb-4 border-b border-line flex flex-wrap items-center gap-3 justify-between sticky top-0 bg-surface z-10">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-ink-3 mb-1">
            Clause {clause.index + 1}
            {clause.heading ? ` — ${clause.heading}` : ""}
          </p>
          <h2 className="font-display font-semibold text-xl leading-tight">
            {review?.classification ?? clause.heading ?? "Unclassified"}
          </h2>
        </div>
        {review && (
          <div className="flex items-center gap-2">
            <VerdictLabel verdict={review.verdict} />
            <RiskBadge risk={review.risk} />
          </div>
        )}
      </header>

      <div className="px-6 py-5 space-y-6">
        {!review && (
          <div>
            <SectionLabel>Original text</SectionLabel>
            <p className="leading-relaxed text-[15px]">{clause.text}</p>
            {run && run.status !== "failed" && (
              <p className="mt-4 text-ink-3 text-sm font-mono text-xs uppercase tracking-wider">
                <span className="inline-block h-2 w-2 rounded-full bg-red animate-pulse mr-2" />
                Awaiting review…
              </p>
            )}
          </div>
        )}

        {review && !review.edit && (
          <>
            <div>
              <SectionLabel>Original text</SectionLabel>
              <p className="leading-relaxed text-[15px]">{clause.text}</p>
            </div>
            <div
              className={`border rounded-sm px-4 py-3 flex gap-3 ${
                review.verdict === "compliant"
                  ? "border-good/30 bg-good-soft"
                  : "border-line bg-paper-2"
              }`}
            >
              {review.verdict === "compliant" ? (
                <Check size={16} className="text-good shrink-0 mt-0.5" />
              ) : (
                <BookMarked size={16} className="text-ink-3 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-sm leading-relaxed text-ink-2">{review.riskRationale}</p>
                <MatchedRules ids={review.matchedRuleIds} rules={rules} />
              </div>
            </div>
          </>
        )}

        {review?.edit && (
          <>
            <div>
              <SectionLabel>
                Proposed redline{" "}
                <span className="normal-case tracking-normal text-ink-3">
                  — <span className="diff-del">deletions</span> ·{" "}
                  <span className="diff-add">insertions</span>
                </span>
              </SectionLabel>
              <p className="leading-relaxed text-[15px]">
                {wordDiff(clause.text, review.edit.revisedText).map((part, i) => (
                  <span
                    key={i}
                    className={part.added ? "diff-add" : part.removed ? "diff-del" : undefined}
                  >
                    {part.value}
                  </span>
                ))}
              </p>
            </div>

            <div className="border border-line rounded-sm px-4 py-3 bg-paper-2/60">
              <SectionLabel>Why</SectionLabel>
              <p className="text-sm leading-relaxed text-ink-2">{review.edit.rationale}</p>
              <p className="text-sm leading-relaxed text-ink-3 mt-2">{review.riskRationale}</p>
              <MatchedRules ids={review.edit.citations} rules={rules} label="Required by" />
            </div>
          </>
        )}

        {review && review.grounding.flags.length > 0 && (
          <div className="border border-warn/40 bg-warn-soft rounded-sm px-4 py-3 flex gap-3">
            <ShieldAlert size={16} className="text-warn shrink-0 mt-0.5" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-warn mb-1">
                Grounding flags
              </p>
              <ul className="text-sm text-ink-2 space-y-1">
                {review.grounding.flags.map((flag) => (
                  <li key={flag}>{flag}</li>
                ))}
              </ul>
              {review.edit && (
                <p className="text-xs text-ink-3 mt-2">
                  No citation, no redline — this edit is excluded from the tracked-changes export
                  until it passes grounding.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

function MatchedRules({
  ids,
  rules,
  label = "Applicable rules",
}: {
  ids: string[];
  rules: Map<string, { id: string; title: string; requirement: string }>;
  label?: string;
}) {
  if (ids.length === 0) return null;
  return (
    <div className="mt-3">
      <p className="font-mono text-[10px] uppercase tracking-widest text-ink-3 mb-1.5">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {ids.map((id) => {
          const rule = rules.get(id);
          return (
            <span
              key={id}
              title={rule ? `${rule.title} — ${rule.requirement}` : "Unknown rule"}
              className={`font-mono text-[10px] px-2 py-1 rounded-sm border cursor-help ${
                rule
                  ? "border-line-2 bg-surface text-ink-2"
                  : "border-red/50 bg-red-soft text-red"
              }`}
            >
              {id}
              {rule ? ` · ${rule.title}` : " · unknown"}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-mono text-[10px] uppercase tracking-widest text-ink-3 mb-2">{children}</p>
  );
}

function EmptyDetail() {
  return (
    <div className="border border-line bg-surface/60 rounded-sm grid place-items-center py-24 text-ink-3">
      Select a clause to inspect its review.
    </div>
  );
}
