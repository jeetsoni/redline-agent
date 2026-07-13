import { ArrowRight, BookOpenCheck, FileUp, ScrollText, ShieldCheck } from "lucide-react";
import { useRef, useState } from "react";
import { useApp } from "../store";
import { SeverityBadge } from "./badges";

export function Landing() {
  const boot = useApp((s) => s.boot);
  const loadSample = useApp((s) => s.loadSample);

  return (
    <div className="mx-auto max-w-7xl px-6 w-full">
      <section className="grid lg:grid-cols-[1.2fr_0.8fr] gap-12 pt-14 pb-10">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-red mb-5">
            Rulebook-driven contract review
          </p>
          <h1 className="font-display font-medium text-5xl md:text-6xl leading-[1.04] tracking-tight">
            Your playbook,
            <br />
            applied.{" "}
            <em className="not-italic relative inline-block">
              <span className="diff-del">In hours.</span>
            </em>{" "}
            <span className="diff-add">In tracked changes.</span>
          </h1>
          <p className="mt-6 text-lg text-ink-2 max-w-xl leading-relaxed">
            Upload a contract and a negotiation playbook. An AI agent reviews clause by clause,
            proposes redlines your counsel can accept or reject natively in Word — and proves
            every edit is grounded in a rule, not a hallucination.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              onClick={() => void loadSample()}
              className="group inline-flex items-center gap-2.5 bg-red hover:bg-red-dark text-surface px-6 py-3.5 rounded-sm font-mono text-sm uppercase tracking-wider transition-colors"
            >
              <ScrollText size={16} />
              Review the sample NDA
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
            </button>
            <span className="text-ink-3 text-sm">
              12 clauses · 8 redlines · 2 missing provisions
            </span>
          </div>

          <UploadZone />
        </div>

        <aside className="lg:pt-2">
          <PlaybookCard />
          <HowItWorks />
        </aside>
      </section>

      <footer className="border-t border-line py-6 mb-4 flex flex-wrap items-center justify-between gap-3 text-ink-3 text-sm">
        <span>
          Built by <span className="text-ink-2">Jeet Adeshara</span> — MERN + Vercel AI SDK, clean
          architecture, native OOXML tracked changes.
        </span>
        <span className="font-mono text-[10px] uppercase tracking-widest">
          {boot?.llm.configured ? `live model: ${boot.llm.modelId}` : "demo runs on a cached sample review"}
        </span>
      </footer>
    </div>
  );
}

function UploadZone() {
  const uploadFile = useApp((s) => s.uploadFile);
  const pasteText = useApp((s) => s.pasteText);
  const [dragging, setDragging] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const onFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void uploadFile(file);
  };

  return (
    <div className="mt-10 max-w-xl">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          onFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        className={`cursor-pointer border border-dashed rounded-sm px-6 py-6 flex items-center gap-4 transition-colors ${
          dragging ? "border-red bg-red-soft/50" : "border-line-2 bg-surface/60 hover:border-ink-3"
        }`}
      >
        <FileUp size={20} className="text-ink-3 shrink-0" />
        <div>
          <p className="text-ink-2">
            Drop your own contract here — <span className="text-ink">.docx</span>,{" "}
            <span className="text-ink">.txt</span> or{" "}
            <button
              className="underline underline-offset-2 hover:text-red"
              onClick={(e) => {
                e.stopPropagation();
                setPasteOpen((v) => !v);
              }}
            >
              paste text
            </button>
          </p>
          <p className="text-ink-3 text-xs mt-1">
            Reviewed against the default playbook. Nothing is stored beyond this demo database.
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".docx,.txt,.md"
          className="hidden"
          onChange={(e) => onFiles(e.target.files)}
        />
      </div>

      {pasteOpen && (
        <div className="mt-3 border border-line rounded-sm bg-surface p-4 rise-in">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contract title"
            className="w-full bg-transparent border-b border-line pb-2 mb-3 outline-none placeholder:text-ink-3"
          />
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste the contract text (numbered clauses work best)…"
            rows={6}
            className="w-full bg-transparent outline-none resize-y placeholder:text-ink-3 text-sm leading-relaxed"
          />
          <div className="flex justify-end">
            <button
              disabled={text.trim().length < 40}
              onClick={() => void pasteText(text, title || "Pasted contract")}
              className="disabled:opacity-40 inline-flex items-center gap-2 bg-ink text-surface px-4 py-2 rounded-sm font-mono text-xs uppercase tracking-wider hover:bg-red transition-colors"
            >
              Review it
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PlaybookCard() {
  const boot = useApp((s) => s.boot);
  const setTab = useApp((s) => s.setTab);
  if (!boot) return null;
  const { playbook } = boot;
  const preview = playbook.rules.slice(0, 5);

  return (
    <div className="border border-line bg-surface rounded-sm p-5 shadow-[4px_4px_0_0_var(--color-line)]">
      <div className="flex items-center gap-2 mb-1">
        <BookOpenCheck size={15} className="text-red" />
        <h2 className="font-display font-semibold text-lg">{playbook.name}</h2>
      </div>
      <p className="text-ink-3 text-xs mb-4">
        {playbook.rules.length} negotiation rules · customer side
      </p>
      <ul className="space-y-2.5">
        {preview.map((rule) => (
          <li key={rule.id} className="flex items-start gap-2.5">
            <code className="font-mono text-[10px] text-ink-3 bg-paper-2 border border-line rounded-sm px-1.5 py-0.5 mt-0.5 whitespace-nowrap">
              {rule.id}
            </code>
            <span className="text-sm text-ink-2 leading-snug flex-1">{rule.title}</span>
            <SeverityBadge severity={rule.severity} compact />
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-ink-3">
        …and {playbook.rules.length - preview.length} more. The full playbook is visible during
        review<button className="hidden" onClick={() => setTab("playbook")} />.
      </p>
    </div>
  );
}

function HowItWorks() {
  const steps = [
    {
      icon: <ScrollText size={15} />,
      title: "Segment & classify",
      body: "The document splits into clauses; the agent classifies each one.",
    },
    {
      icon: <BookOpenCheck size={15} />,
      title: "Apply the playbook",
      body: "Each clause is checked against your rules — edits cite the rule that requires them.",
    },
    {
      icon: <ShieldCheck size={15} />,
      title: "Verify & export",
      body: "Deterministic grounding checks score the run; redlines export as native Word tracked changes.",
    },
  ];
  return (
    <ol className="mt-6 space-y-4">
      {steps.map((step, i) => (
        <li key={step.title} className="flex gap-3.5">
          <span className="font-mono text-[10px] text-ink-3 pt-1">0{i + 1}</span>
          <div>
            <p className="flex items-center gap-2 font-medium text-ink">
              <span className="text-red">{step.icon}</span>
              {step.title}
            </p>
            <p className="text-sm text-ink-2 leading-snug mt-0.5">{step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
