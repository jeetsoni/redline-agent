import { Clause } from "../entities/contract";
import { Playbook, findRule } from "../entities/playbook";
import { ClauseReview, GroundingReport } from "../entities/review";
import { ClauseReviewDraft } from "../interfaces/review-model";

/**
 * Deterministic trust layer: the model's output is only accepted as-is when
 * every citation resolves to a real rule and the edit is anchored to the
 * clause it claims to rewrite. Anything else is flagged, never hidden.
 */
export function applyGroundingChecks(
  draft: ClauseReviewDraft,
  clause: Clause,
  playbook: Playbook
): ClauseReview {
  const flags: string[] = [];

  const citedIds = [
    ...new Set([...(draft.edit?.citations ?? []), ...draft.matchedRuleIds]),
  ];
  const unknownIds = citedIds.filter((id) => !findRule(playbook, id));
  if (unknownIds.length > 0) {
    flags.push(`cites unknown rule id(s): ${unknownIds.join(", ")}`);
  }

  let anchored = true;
  if (draft.edit) {
    if (draft.edit.citations.length === 0) {
      flags.push("edit proposed without citing any playbook rule");
    }
    const revised = draft.edit.revisedText.trim();
    if (revised.length === 0) {
      anchored = false;
      flags.push("edit has empty revised text");
    } else if (normalize(revised) === normalize(clause.text)) {
      anchored = false;
      flags.push("edit proposes no actual change to the clause");
    }
  }

  const grounding: GroundingReport = {
    citationsValid: unknownIds.length === 0,
    anchored,
    flags,
  };

  return { ...draft, clauseIndex: clause.index, grounding };
}

function normalize(text: string): string {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}
