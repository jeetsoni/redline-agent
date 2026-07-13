import { useApp } from "../store";
import { ClauseDetail } from "./ClauseDetail";
import { ClauseList } from "./ClauseList";
import { EvalsPanel } from "./EvalsPanel";
import { GapsPanel } from "./GapsPanel";
import { PlaybookPanel } from "./PlaybookPanel";

const TABS = [
  { id: "review", label: "Review" },
  { id: "gaps", label: "Missing provisions" },
  { id: "evals", label: "Evals" },
  { id: "playbook", label: "Playbook" },
] as const;

export function ReviewBoard() {
  const tab = useApp((s) => s.tab);
  const setTab = useApp((s) => s.setTab);
  const run = useApp((s) => s.run);

  return (
    <div className="mx-auto max-w-7xl px-6 w-full flex-1 flex flex-col pb-8">
      <nav className="flex gap-1 pt-4 pb-3" aria-label="Review sections">
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-sm font-mono text-xs uppercase tracking-wider transition-colors ${
                active
                  ? "bg-ink text-surface"
                  : "text-ink-2 hover:text-ink hover:bg-paper-2"
              }`}
            >
              {t.label}
              {t.id === "gaps" && run && run.gaps.length > 0 && (
                <span
                  className={`ml-2 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full text-[9px] ${
                    active ? "bg-surface text-ink" : "bg-red text-surface"
                  }`}
                >
                  {run.gaps.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {tab === "review" && (
        <div className="grid lg:grid-cols-[380px_1fr] gap-6 flex-1 min-h-0">
          <ClauseList />
          <ClauseDetail />
        </div>
      )}
      {tab === "gaps" && <GapsPanel />}
      {tab === "evals" && <EvalsPanel />}
      {tab === "playbook" && <PlaybookPanel />}
    </div>
  );
}
