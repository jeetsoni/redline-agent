export interface DiffPart {
  value: string;
  added?: boolean;
  removed?: boolean;
}

/** Tokenizes into words with their trailing whitespace attached. */
function tokenize(text: string): string[] {
  return text.match(/\S+\s*|\s+/g) ?? [];
}

/**
 * Word-level LCS diff (same output shape as jsdiff's diffWords). Clause texts
 * are a few hundred tokens, so the O(n·m) table is well within budget.
 */
export function wordDiff(oldText: string, newText: string): DiffPart[] {
  const a = tokenize(oldText);
  const b = tokenize(newText);
  const n = a.length;
  const m = b.length;

  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] =
        a[i].trim() === b[j].trim()
          ? lcs[i + 1][j + 1] + 1
          : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  const parts: DiffPart[] = [];
  const push = (value: string, added?: boolean, removed?: boolean) => {
    const last = parts[parts.length - 1];
    if (last && !!last.added === !!added && !!last.removed === !!removed) {
      last.value += value;
    } else {
      parts.push({ value, added, removed });
    }
  };

  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i].trim() === b[j].trim()) {
      push(b[j]);
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      push(a[i], false, true);
      i++;
    } else {
      push(b[j], true, false);
      j++;
    }
  }
  while (i < n) push(a[i++], false, true);
  while (j < m) push(b[j++], true, false);

  return parts;
}
