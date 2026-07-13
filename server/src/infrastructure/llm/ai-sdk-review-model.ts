import { generateObject, jsonSchema, LanguageModel } from "ai";
import { z } from "zod";
import { Clause } from "../../domain/entities/contract";
import { Playbook, Rule } from "../../domain/entities/playbook";
import { GapFinding } from "../../domain/entities/review";
import {
  ClauseReviewDraft,
  ReviewContext,
  ReviewModel,
} from "../../domain/interfaces/review-model";

/**
 * The wire schema is hand-authored JSON Schema (explicit generic, no type-level
 * zod inference — which trips TS's deep-instantiation guard via generateObject).
 * Zod still runs as the runtime validator through the `validate` hook, so a
 * malformed model response is rejected and retried by the SDK.
 */

const clauseReviewZod = z.object({
  classification: z.string(),
  matchedRuleIds: z.array(z.string()),
  verdict: z.enum(["compliant", "needs_edit", "non_standard", "info"]),
  risk: z.enum(["none", "low", "medium", "high", "critical"]),
  riskRationale: z.string(),
  edit: z
    .object({
      revisedText: z.string(),
      rationale: z.string(),
      citations: z.array(z.string()),
    })
    .nullable(),
});

const clauseReviewOutput = jsonSchema<ClauseReviewDraft>(
  {
    type: "object",
    additionalProperties: false,
    required: ["classification", "matchedRuleIds", "verdict", "risk", "riskRationale", "edit"],
    properties: {
      classification: {
        type: "string",
        description: "Clause category in 2-4 words, e.g. 'Confidentiality term', 'Governing law'",
      },
      matchedRuleIds: {
        type: "array",
        items: { type: "string" },
        description: "Ids of playbook rules that apply to this clause; empty when none apply",
      },
      verdict: {
        type: "string",
        enum: ["compliant", "needs_edit", "non_standard", "info"],
      },
      risk: {
        type: "string",
        enum: ["none", "low", "medium", "high", "critical"],
      },
      riskRationale: {
        type: "string",
        description: "One or two sentences explaining the risk assessment",
      },
      edit: {
        description: "Null when the clause is acceptable as written",
        anyOf: [
          {
            type: "object",
            additionalProperties: false,
            required: ["revisedText", "rationale", "citations"],
            properties: {
              revisedText: {
                type: "string",
                description:
                  "Complete replacement text for the clause. Preserve the clause number/heading and any wording the rules do not require changing.",
              },
              rationale: {
                type: "string",
                description: "Why this edit is required, in plain language",
              },
              citations: {
                type: "array",
                items: { type: "string" },
                description: "Playbook rule ids that require this edit — never invent ids",
              },
            },
          },
          { type: "null" },
        ],
      },
    },
  },
  {
    validate: (value) => {
      const result = clauseReviewZod.safeParse(value);
      return result.success
        ? { success: true, value: result.data as ClauseReviewDraft }
        : { success: false, error: result.error };
    },
  }
);

interface GapDraft {
  ruleId: string;
  note: string;
  suggestedClauseText: string;
}

const gapZod = z.object({
  gaps: z.array(
    z.object({
      ruleId: z.string(),
      note: z.string(),
      suggestedClauseText: z.string(),
    })
  ),
});

const gapOutput = jsonSchema<{ gaps: GapDraft[] }>(
  {
    type: "object",
    additionalProperties: false,
    required: ["gaps"],
    properties: {
      gaps: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["ruleId", "note", "suggestedClauseText"],
          properties: {
            ruleId: {
              type: "string",
              description: "Id of the must-exist rule that is not satisfied",
            },
            note: {
              type: "string",
              description: "One sentence on why the contract fails this requirement",
            },
            suggestedClauseText: {
              type: "string",
              description: "Ready-to-insert clause text (no numbering) satisfying the requirement",
            },
          },
        },
      },
    },
  },
  {
    validate: (value) => {
      const result = gapZod.safeParse(value);
      return result.success
        ? { success: true, value: result.data }
        : { success: false, error: result.error };
    },
  }
);

function renderPlaybook(playbook: Playbook): string {
  const rules = playbook.rules
    .map((rule) => {
      const fallback = rule.fallback ? `\n  Fallback: ${rule.fallback}` : "";
      return `- [${rule.id}] (${rule.severity}) ${rule.title}\n  Requirement: ${rule.requirement}${fallback}`;
    })
    .join("\n");
  return `Playbook: ${playbook.name}\nReview perspective: ${playbook.perspective}\nRules:\n${rules}`;
}

const REVIEW_SYSTEM = `You are a senior contract reviewer. You review one clause at a time against a fixed negotiation playbook.

Hard constraints:
- Apply ONLY the playbook rules provided. Do not invent policies, preferences, or legal standards beyond them.
- Cite rules by their exact ids. Never fabricate a rule id.
- Propose an edit ONLY when a rule requires a change. If the clause already satisfies every applicable rule, verdict is "compliant" and edit is null.
- Recitals, definitions, and boilerplate with no applicable rule get verdict "info", risk "none", edit null.
- "non_standard" is for clauses no rule covers but a careful reviewer would flag for human attention.
- When editing: keep the clause number and heading exactly as written, change only what the rules require, and keep the revision in the same drafting style. Prefer the rule's Requirement; use its Fallback only when the requirement cannot fit the clause structure.
- Be conservative and precise. Lawyers will accept or reject each change in Word.`;

/** Reasoning models (o-series, gpt-5 family) reject non-default temperature. */
function supportsTemperature(modelId: string): boolean {
  return !/(^|\/)(o[134](-|$)|gpt-5)/i.test(modelId);
}

export class AiSdkReviewModel implements ReviewModel {
  private readonly temperature: number | undefined;

  constructor(
    private readonly languageModel: LanguageModel,
    public readonly modelId: string
  ) {
    this.temperature = supportsTemperature(modelId) ? 0.2 : undefined;
  }

  async reviewClause(clause: Clause, context: ReviewContext): Promise<ClauseReviewDraft> {
    const { object } = await generateObject({
      model: this.languageModel,
      schema: clauseReviewOutput,
      temperature: this.temperature,
      system: REVIEW_SYSTEM,
      prompt: [
        renderPlaybook(context.playbook),
        `Contract: ${context.contractTitle}`,
        `Clause ${clause.index + 1}${clause.heading ? ` (${clause.heading})` : ""}:`,
        clause.text,
      ].join("\n\n"),
    });
    if (!object) throw new Error("Model returned no structured output");
    return object;
  }

  async findGaps(
    clauses: Clause[],
    mustExistRules: Rule[],
    context: ReviewContext
  ): Promise<GapFinding[]> {
    const digest = clauses
      .map((c) => `Clause ${c.index + 1}${c.heading ? ` (${c.heading})` : ""}: ${c.text}`)
      .join("\n");
    const requirements = mustExistRules
      .map((rule) => `- [${rule.id}] (${rule.severity}) ${rule.title}: ${rule.requirement}`)
      .join("\n");

    const { object } = await generateObject({
      model: this.languageModel,
      schema: gapOutput,
      temperature: this.temperature,
      system:
        "You audit a contract for missing required provisions. A requirement is missing when no clause in the contract satisfies it. A requirement is satisfied only by language that expressly addresses its specific subject matter — general confidentiality obligations or boilerplate do not satisfy a specific requirement (for example, a publicity/no-announcement restriction or a return-of-materials obligation must be explicit to count). Cite requirements by their exact ids; never invent ids. Suggested clause text must be self-contained and match the contract's drafting style.",
      prompt: [
        `Contract: ${context.contractTitle}`,
        `Required provisions:\n${requirements}`,
        `Full contract:\n${digest}`,
        "List every required provision that is NOT satisfied by any clause above. If all are satisfied, return an empty list.",
      ].join("\n\n"),
    });
    if (!object) throw new Error("Model returned no structured output");

    const byId = new Map(mustExistRules.map((rule) => [rule.id, rule]));
    return object.gaps
      .filter((gap) => byId.has(gap.ruleId))
      .map((gap) => {
        const rule = byId.get(gap.ruleId)!;
        return {
          ruleId: rule.id,
          title: rule.title,
          severity: rule.severity,
          note: gap.note,
          suggestedClauseText: gap.suggestedClauseText,
        };
      });
  }
}
