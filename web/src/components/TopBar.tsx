import { Download, FileText, RotateCcw } from "lucide-react";
import { api } from "../lib/api";
import { useApp } from "../store";

export function TopBar() {
  const phase = useApp((s) => s.phase);
  const run = useApp((s) => s.run);
  const contract = useApp((s) => s.contract);
  const reset = useApp((s) => s.reset);
  const boot = useApp((s) => s.boot);

  const reviewing = phase === "review";
  const done = run?.status === "completed";

  return (
    <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-6 pt-5 pb-4 flex items-end justify-between gap-4">
        <button
          onClick={reviewing ? reset : undefined}
          className="text-left group"
          title={reviewing ? "Back to start" : "Redline Agent"}
        >
          <div className="font-display font-semibold text-2xl leading-none tracking-tight">
            <span className="relative inline-block wordmark-strike">Redline</span>{" "}
            <span className="text-red">Agent</span>
          </div>
          <div className="mt-1 font-mono text-[10px] tracking-[0.22em] uppercase text-ink-3">
            Contract review, grounded in your playbook
          </div>
        </button>

        <div className="flex items-center gap-3">
          {reviewing && contract && (
            <div className="hidden md:flex items-center gap-2 text-ink-2 text-sm mr-2 max-w-xs">
              <FileText size={14} className="shrink-0 text-ink-3" />
              <span className="truncate" title={contract.title}>
                {contract.title}
              </span>
            </div>
          )}

          {run?.isSample && (
            <span className="font-mono text-[10px] uppercase tracking-widest px-2 py-1 border border-line-2 text-ink-2 rounded-sm bg-paper-2">
              Sample · pre-computed
            </span>
          )}
          {!run?.isSample && run && run.model && (
            <span
              className="font-mono text-[10px] uppercase tracking-widest px-2 py-1 border border-line-2 text-ink-2 rounded-sm bg-paper-2"
              title="Model used for this run"
            >
              {run.model}
            </span>
          )}
          {phase === "landing" && (
            <span
              className={`font-mono text-[10px] uppercase tracking-widest px-2 py-1 rounded-sm border ${
                boot?.llm.configured
                  ? "border-good/40 text-good bg-good-soft"
                  : "border-line-2 text-ink-3 bg-paper-2"
              }`}
              title={
                boot?.llm.configured
                  ? `Live reviews via ${boot.llm.modelId}`
                  : "Set an LLM API key on the server to enable live reviews"
              }
            >
              {boot?.llm.configured ? "Live LLM ready" : "Sample mode"}
            </span>
          )}

          {done && run && (
            <a
              href={api.exportUrl(run.id)}
              className="inline-flex items-center gap-2 bg-ink text-surface hover:bg-red transition-colors px-4 py-2 rounded-sm font-mono text-xs uppercase tracking-wider"
            >
              <Download size={14} />
              Tracked changes .docx
            </a>
          )}
          {reviewing && (
            <button
              onClick={reset}
              className="inline-flex items-center gap-2 border border-line-2 hover:border-ink text-ink-2 hover:text-ink transition-colors px-3 py-2 rounded-sm font-mono text-xs uppercase tracking-wider"
            >
              <RotateCcw size={13} />
              New
            </button>
          )}
        </div>
      </div>
      <div className="double-rule mx-6 max-w-7xl lg:mx-auto" />
      <ProgressRail />
    </header>
  );
}

function ProgressRail() {
  const run = useApp((s) => s.run);
  if (!run || run.status === "completed" || run.status === "failed") return null;

  const total = run.total || 1;
  const done = run.reviews.length;
  const percent = Math.round((done / total) * 100);

  return (
    <div className="mx-auto max-w-7xl px-6 py-2">
      <div className="flex items-center gap-3">
        <div className="h-[3px] flex-1 bg-paper-2 rounded-full overflow-hidden">
          <div
            className="h-full bg-red transition-all duration-500"
            style={{ width: `${Math.max(percent, 4)}%` }}
          />
        </div>
        <span className="font-mono text-[10px] uppercase tracking-widest text-ink-2 whitespace-nowrap">
          Reviewing clause {Math.min(done + 1, total)} of {total}
        </span>
      </div>
    </div>
  );
}
