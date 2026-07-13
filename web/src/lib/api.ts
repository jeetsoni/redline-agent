import { Bootstrap, Contract, ReviewEvent, ReviewRun } from "./types";

async function json<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error((body as { error?: string }).error ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  bootstrap: () => fetch("/api/bootstrap").then((r) => json<Bootstrap>(r)),

  getContract: (id: string) => fetch(`/api/contracts/${id}`).then((r) => json<Contract>(r)),

  uploadContract: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return fetch("/api/contracts", { method: "POST", body: form }).then((r) => json<Contract>(r));
  },

  pasteContract: (text: string, title: string) =>
    fetch("/api/contracts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, title }),
    }).then((r) => json<Contract>(r)),

  startReview: (contractId: string) =>
    fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contractId }),
    }).then((r) => json<ReviewRun>(r)),

  getRun: (id: string) => fetch(`/api/reviews/${id}`).then((r) => json<ReviewRun>(r)),

  exportUrl: (runId: string) => `/api/reviews/${runId}/export`,

  /** Subscribes to run events; returns a disposer. */
  subscribe(runId: string, onEvent: (event: ReviewEvent) => void, onError: () => void): () => void {
    const source = new EventSource(`/api/reviews/${runId}/events`);
    source.onmessage = (message) => {
      try {
        onEvent(JSON.parse(message.data) as ReviewEvent);
      } catch {
        // Ignore malformed frames (heartbeats are comment-only and never land here).
      }
    };
    source.onerror = () => {
      // EventSource retries transient drops itself; a CLOSED state is final.
      if (source.readyState === EventSource.CLOSED) onError();
    };
    return () => source.close();
  },
};
