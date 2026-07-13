import { FilePlus2 } from "lucide-react";
import { useApp } from "../store";
import { SeverityBadge } from "./badges";

export function GapsPanel() {
  const run = useApp((s) => s.run);

  if (!run || run.status !== "completed") {
    return (
      <p className="text-ink-3 py-16 text-center">
        Missing-provision analysis appears once the review completes.
      </p>
    );
  }

  if (run.gaps.length === 0) {
    return (
      <div className="border border-good/30 bg-good-soft rounded-sm px-6 py-8 text-center max-w-xl mx-auto mt-8">
        <p className="font-display text-xl mb-1">Nothing missing</p>
        <p className="text-ink-2 text-sm">
          Every must-exist rule in the playbook is satisfied by at least one clause.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <p className="text-ink-2 mb-5 leading-relaxed">
        The playbook marks certain provisions as <em>required</em>. These are absent from the
        contract — each comes with ready-to-insert language, included as insertions in the
        exported tracked-changes document.
      </p>
      <div className="space-y-4">
        {run.gaps.map((gap) => (
          <article key={gap.ruleId} className="border border-line bg-surface rounded-sm p-5">
            <header className="flex flex-wrap items-center gap-2.5 mb-2">
              <FilePlus2 size={15} className="text-add" />
              <h3 className="font-display font-semibold text-lg">{gap.title}</h3>
              <SeverityBadge severity={gap.severity} />
              <code className="font-mono text-[10px] text-ink-3 bg-paper-2 border border-line rounded-sm px-1.5 py-0.5">
                {gap.ruleId}
              </code>
            </header>
            <p className="text-sm text-ink-2 mb-3">{gap.note}</p>
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink-3 mb-1.5">
              Suggested clause
            </p>
            <p className="leading-relaxed text-[15px]">
              <span className="diff-add">{gap.suggestedClauseText}</span>
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
