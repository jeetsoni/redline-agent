import { useApp } from "../store";
import { SeverityBadge } from "./badges";

export function PlaybookPanel() {
  const boot = useApp((s) => s.boot);
  if (!boot) return null;
  const { playbook } = boot;

  const categories = [...new Set(playbook.rules.map((r) => r.category))];

  return (
    <div className="max-w-3xl">
      <header className="mb-6">
        <h2 className="font-display font-semibold text-2xl">{playbook.name}</h2>
        <p className="text-ink-2 mt-1 leading-relaxed">{playbook.description}</p>
        <p className="mt-3 border-l-2 border-red pl-3 text-sm text-ink-2 italic max-w-2xl">
          {playbook.perspective}
        </p>
      </header>

      {categories.map((category) => (
        <section key={category} className="mb-6">
          <h3 className="font-mono text-[10px] uppercase tracking-widest text-ink-3 mb-2.5">
            {category}
          </h3>
          <div className="space-y-2.5">
            {playbook.rules
              .filter((rule) => rule.category === category)
              .map((rule) => (
                <article key={rule.id} className="border border-line bg-surface rounded-sm p-4">
                  <header className="flex flex-wrap items-center gap-2 mb-1.5">
                    <code className="font-mono text-[10px] text-ink-3 bg-paper-2 border border-line rounded-sm px-1.5 py-0.5">
                      {rule.id}
                    </code>
                    <h4 className="font-medium">{rule.title}</h4>
                    <SeverityBadge severity={rule.severity} compact />
                    {rule.mustExist && (
                      <span className="font-mono text-[9px] uppercase tracking-wider text-add border border-add/40 bg-add-soft rounded-sm px-1.5 py-px">
                        must exist
                      </span>
                    )}
                  </header>
                  <p className="text-sm text-ink-2 leading-relaxed">{rule.requirement}</p>
                  {rule.fallback && (
                    <p className="text-sm text-ink-3 leading-relaxed mt-1.5">
                      <span className="font-mono text-[10px] uppercase tracking-wider mr-1.5">
                        Fallback:
                      </span>
                      {rule.fallback}
                    </p>
                  )}
                </article>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
