import { Clause } from "../entities/contract";

const HEADING_PATTERNS: RegExp[] = [
  // "1. Confidentiality." / "12) Term" / "3 - Indemnification"
  /^\s*(\d{1,2})\s*[\.\)\-:]\s+(.*)$/,
  // "Section 4. Term" / "Article IV — Remedies"
  /^\s*(?:section|article)\s+([\dIVXLC]+)\s*[\.\)\-:—]?\s*(.*)$/i,
];

const MIN_CLAUSE_LENGTH = 60;

interface Block {
  heading: string | null;
  lines: string[];
}

function matchHeading(line: string): { heading: string | null } | null {
  for (const pattern of HEADING_PATTERNS) {
    const match = line.match(pattern);
    if (match) {
      const title = (match[2] ?? "").trim();
      // Take the leading phrase as the heading; the rest stays in the body.
      const headingText = title.split(/(?<=[.:])\s/)[0]?.replace(/[.:]$/, "").trim() ?? "";
      return { heading: headingText || null };
    }
  }
  return null;
}

/**
 * Splits raw contract text into clauses. Numbered/sectioned documents split on
 * headings; unstructured text falls back to paragraph grouping. Tiny fragments
 * merge into their predecessor so the reviewer always sees complete provisions.
 */
export function segmentContract(rawText: string): Clause[] {
  const lines = rawText.replace(/\r\n/g, "\n").split("\n");

  const blocks: Block[] = [];
  let current: Block | null = null;
  let sawNumberedHeading = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (current && !sawNumberedHeading) {
        // Paragraph mode: blank line closes the block.
        blocks.push(current);
        current = null;
      }
      continue;
    }

    const headingMatch = matchHeading(trimmed);
    if (headingMatch) {
      sawNumberedHeading = true;
      if (current) blocks.push(current);
      current = { heading: headingMatch.heading, lines: [trimmed] };
    } else {
      if (!current) current = { heading: null, lines: [] };
      current.lines.push(trimmed);
    }
  }
  if (current) blocks.push(current);

  // Merge fragments too small to review on their own (titles, signature lines).
  const merged: Block[] = [];
  for (const block of blocks) {
    const text = block.lines.join(" ");
    const previous = merged[merged.length - 1];
    if (text.length < MIN_CLAUSE_LENGTH && previous && !block.heading) {
      previous.lines.push(...block.lines);
    } else {
      merged.push(block);
    }
  }

  return merged
    .map((block) => ({
      heading: block.heading,
      text: block.lines.join(" ").replace(/\s+/g, " ").trim(),
    }))
    .filter((block) => block.text.length > 0)
    .map((block, index) => ({ index, heading: block.heading, text: block.text }));
}
