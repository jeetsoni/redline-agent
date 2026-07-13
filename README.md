# Redline Agent

**Rulebook-driven contract review.** Upload a contract and a negotiation playbook — an AI agent reviews it clause by clause, proposes redlines that download as **native Word tracked changes** (Accept/Reject works), and proves every edit is **grounded in a real rule**, not a hallucination.

**Live demo:** [redline-agent-production.up.railway.app](https://redline-agent-production.up.railway.app/?sample=1) — the `?sample=1` link drops you straight into a pre-computed review; upload your own document for a live run.

> Built as a clean-room demo in the legal-AI problem space: MERN + TypeScript + Vercel AI SDK, clean architecture end to end.

## Why this exists

Legal AI tools generate impressive-looking review output — but two questions decide whether lawyers can actually trust them:

1. **Whose standards is the AI applying?** Redline Agent applies *your* playbook — explicit rules with ids, severities, requirements, and fallbacks — and refuses to invent policy beyond it.
2. **How do you know it isn't making things up?** Every model output passes deterministic post-hoc checks: citations must resolve to real rule ids, and every edit must genuinely change the clause it claims to rewrite. The **Evals tab** reports citation coverage, citation validity, and anchor rate — computed by code, not self-reported by the model.

And because lawyers live in Word, the output isn't a PDF imitation of a redline — it's a `.docx` with real OOXML revision marks (`w:ins` / `w:del`) that opens with working tracked changes.

## Feature tour

- **Clause-by-clause agentic review** — segment → classify → match rules → risk-score → propose edit with citations, streamed live over SSE with replay (a refreshed browser never loses progress)
- **Gap analysis** — playbook rules marked `mustExist` are audited across the whole contract; missing provisions come back with ready-to-insert clause text
- **Native tracked-changes export** — deletions/insertions as real Word revisions, authored by "Redline Agent"; gap clauses appended as insertions
- **Grounding evals** — deterministic trust layer + run-level scorecard
- **Zero-config demo** — no API key? A pre-computed sample review of a deliberately problematic NDA still exercises the full UI. No MongoDB? An in-memory instance boots automatically in dev.

## Architecture

Clean architecture (ports & adapters): the domain layer knows nothing about Mongo, Express, or any LLM vendor.

```mermaid
graph LR
    subgraph presentation
        R[Express routes] --> S[SSE endpoint]
    end
    subgraph domain
        UC1[IngestContract] --> SEG[segmenter]
        UC2[RunReview] --> GC[grounding checks]
        UC2 --> EV[eval report]
        UC3[ExportRedline]
        P1((ReviewModel port))
        P2((Repos port))
        P3((EventBus port))
        P4((Exporter port))
    end
    subgraph infrastructure
        LLM[AI SDK adapter<br/>Anthropic · Gemini · OpenAI] -.implements.-> P1
        DB[(MongoDB / Mongoose)] -.implements.-> P2
        HUB[SSE hub] -.implements.-> P3
        DOCX[docx tracked-changes exporter] -.implements.-> P4
    end
    R --> UC1 & UC2 & UC3
```

```
server/src/
├── domain/            # entities · ports · use-cases · pure services (segmenter, grounding, evals)
├── infrastructure/    # Mongoose repos · AI SDK adapter · OOXML exporter · SSE hub · seeds
└── presentation/      # Express routes · SSE · middleware (upload, rate limit, errors)
web/src/               # React 19 + Zustand + Tailwind 4 (Vite)
```

**Stack:** MongoDB · Express · React · Node (MERN), TypeScript throughout, Vercel AI SDK v5 with structured outputs (Zod), `docx` for OOXML revisions, `mammoth` for .docx parsing, SSE for streaming.

## Run it

```bash
pnpm install
cp .env.example .env        # optional: add an LLM key for live reviews
pnpm dev                    # web on :5173, api on :8787
```

- **No `.env` at all works**: in-memory MongoDB + the cached sample review.
- Add `AI_GATEWAY_API_KEY` (Vercel AI Gateway — one key, any `provider/model` id, default `openai/gpt-4.1-mini`) or a direct `ANTHROPIC_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY` / `OPENAI_API_KEY` to enable live reviews; pick a specific model with `LLM_MODEL`.
- Set `MONGODB_URI` to use a real database (required in production).

```bash
pnpm build && NODE_ENV=production pnpm start   # single service: API serves the built SPA
```

## The grounding contract

The model is never trusted blindly:

| Check | Enforced by |
|---|---|
| Cited rule ids must exist in the playbook | `domain/services/grounding.ts` |
| Edits must actually change their clause (anchoring) | `domain/services/grounding.ts` |
| Edits without citations are flagged | `domain/services/grounding.ts` |
| Run-level scorecard (coverage / validity / anchor rate) | `domain/services/evals.ts` |
| Output shape (no free-text parsing, ever) | Zod schemas + AI SDK `generateObject` |

Grounding failures are **surfaced, not hidden** — a flagged edit renders with a warning in the UI and is excluded from the tracked-changes export.

## Deliberate scope cuts (roadmap)

- Playbook editing UI (rules are seeded; the schema supports CRUD)
- Vector retrieval for large clause libraries (playbooks fit in context at this scale; Atlas Vector Search is the natural next step)
- Multi-tenant auth, org playbook management
- LLM observability wiring (Langfuse hooks are env-stubbed)
- MCP server exposing `review_contract` / `search_playbook` as tools

## Honest limitations

This is a demo, not legal advice. The sample NDA is an original document written for this project with deliberately problematic clauses; the default playbook reflects common customer-side market positions, not any firm's actual standards.

---

Built by **Jeet Adeshara** — [github.com/jeetsoni](https://github.com/jeetsoni) · [linkedin.com/in/jeet-soni](https://www.linkedin.com/in/jeet-soni/)
