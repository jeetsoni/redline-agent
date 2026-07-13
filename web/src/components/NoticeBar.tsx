import { X } from "lucide-react";
import { useApp } from "../store";

export function NoticeBar() {
  const notice = useApp((s) => s.notice);
  const dismiss = useApp((s) => s.dismissNotice);
  if (!notice) return null;

  return (
    <div className="bg-warn-soft border-b border-warn/30">
      <div className="mx-auto max-w-7xl px-6 py-2.5 flex items-start justify-between gap-4">
        <p className="text-sm text-ink-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-warn mr-2">
            Notice
          </span>
          {notice}
        </p>
        <button onClick={dismiss} className="text-ink-3 hover:text-ink shrink-0 mt-0.5">
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
