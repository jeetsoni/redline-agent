import { create } from "zustand";
import { api } from "./lib/api";
import {
  Bootstrap,
  ClauseReview,
  Contract,
  EvalReport,
  GapFinding,
  ReviewStatus,
} from "./lib/types";

export type Tab = "review" | "gaps" | "evals" | "playbook";
export type Phase = "boot" | "landing" | "loading" | "review";

interface RunState {
  id: string;
  status: ReviewStatus;
  isSample: boolean;
  model: string | null;
  reviews: ClauseReview[];
  gaps: GapFinding[];
  evals: EvalReport | null;
  total: number;
  error: string | null;
}

interface AppState {
  phase: Phase;
  boot: Bootstrap | null;
  bootError: string | null;
  contract: Contract | null;
  run: RunState | null;
  selectedClause: number;
  tab: Tab;
  notice: string | null;
  disposeSse: (() => void) | null;

  bootstrap(): Promise<void>;
  loadSample(): Promise<void>;
  uploadFile(file: File): Promise<void>;
  pasteText(text: string, title: string): Promise<void>;
  reset(): void;
  selectClause(index: number): void;
  setTab(tab: Tab): void;
  dismissNotice(): void;
}

function reviewByIndex(reviews: ClauseReview[], index: number): ClauseReview | undefined {
  return reviews.find((r) => r.clauseIndex === index);
}

export const useApp = create<AppState>((set, get) => ({
  phase: "boot",
  boot: null,
  bootError: null,
  contract: null,
  run: null,
  selectedClause: 0,
  tab: "review",
  notice: null,
  disposeSse: null,

  async bootstrap() {
    try {
      const boot = await api.bootstrap();
      set({ boot, phase: "landing" });
      // Deep link: /?sample=1 jumps straight into the sample review.
      if (new URLSearchParams(window.location.search).get("sample")) {
        void get().loadSample();
      }
    } catch (error) {
      set({ bootError: error instanceof Error ? error.message : String(error) });
    }
  },

  async loadSample() {
    const { boot } = get();
    if (!boot) return;
    set({ phase: "loading" });
    try {
      const [run, contract] = await Promise.all([
        api.getRun(boot.sampleRunId),
        api.getContract(boot.sampleContractId),
      ]);
      set({
        contract,
        phase: "review",
        tab: "review",
        selectedClause: firstInterestingClause(run.clauseReviews),
        run: {
          id: run.id,
          status: run.status,
          isSample: true,
          model: run.model,
          reviews: run.clauseReviews,
          gaps: run.gaps,
          evals: run.evals,
          total: contract.clauses.length,
          error: run.error,
        },
      });
    } catch (error) {
      set({
        phase: "landing",
        notice: error instanceof Error ? error.message : String(error),
      });
    }
  },

  async uploadFile(file: File) {
    await ingest(() => api.uploadContract(file), set, get);
  },

  async pasteText(text: string, title: string) {
    await ingest(() => api.pasteContract(text, title), set, get);
  },

  reset() {
    get().disposeSse?.();
    set({
      phase: "landing",
      contract: null,
      run: null,
      selectedClause: 0,
      tab: "review",
      notice: null,
      disposeSse: null,
    });
  },

  selectClause(index: number) {
    set({ selectedClause: index, tab: "review" });
  },

  setTab(tab: Tab) {
    set({ tab });
  },

  dismissNotice() {
    set({ notice: null });
  },
}));

function firstInterestingClause(reviews: ClauseReview[]): number {
  const flagged = reviews.find((r) => r.edit !== null);
  return flagged?.clauseIndex ?? 0;
}

type Set = (partial: Partial<AppState>) => void;
type Get = () => AppState;

async function ingest(create: () => Promise<Contract>, set: Set, get: Get): Promise<void> {
  const { boot } = get();
  set({ phase: "loading", notice: null });
  try {
    const contract = await create();

    if (!boot?.llm.configured) {
      set({
        contract,
        run: null,
        phase: "review",
        tab: "review",
        selectedClause: 0,
        notice:
          "Parsed the document, but live review is disabled — no LLM API key is configured on this deployment. Explore the sample review to see the full flow.",
      });
      return;
    }

    const run = await api.startReview(contract.id);
    const dispose = api.subscribe(
      run.id,
      (event) => {
        const current = get().run;
        if (!current || current.id !== event.runId) return;
        if (event.type === "clause") {
          const existing = reviewByIndex(current.reviews, event.review.clauseIndex);
          const reviews = existing
            ? current.reviews
            : [...current.reviews, event.review].sort((a, b) => a.clauseIndex - b.clauseIndex);
          set({
            run: {
              ...current,
              reviews,
              total: Number.isNaN(event.total) ? current.total : event.total,
            },
          });
        } else if (event.type === "gaps") {
          set({ run: { ...current, gaps: event.gaps } });
        } else if (event.type === "evals") {
          set({ run: { ...current, evals: event.evals } });
        } else if (event.type === "status") {
          set({
            run: { ...current, status: event.status, error: event.error ?? null },
            notice:
              event.status === "failed"
                ? `Review failed: ${event.error ?? "unknown error"}`
                : get().notice,
          });
        }
      },
      () => undefined
    );

    set({
      contract,
      phase: "review",
      tab: "review",
      selectedClause: 0,
      disposeSse: dispose,
      run: {
        id: run.id,
        status: run.status,
        isSample: false,
        model: run.model,
        reviews: [],
        gaps: [],
        evals: null,
        total: contract.clauses.length,
        error: null,
      },
    });
  } catch (error) {
    set({
      phase: "landing",
      notice: error instanceof Error ? error.message : String(error),
    });
  }
}
