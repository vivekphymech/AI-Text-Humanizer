import type { DiffToken } from "@/types/editor";

function tokenizeForDiff(text: string): string[] {
  return text.match(/\s+|[^\s]+/g) ?? [];
}

function coalesce(tokens: DiffToken[]): DiffToken[] {
  const merged: DiffToken[] = [];
  for (const token of tokens) {
    if (!token.value) continue;
    const prev = merged[merged.length - 1];
    if (prev && prev.type === token.type) {
      prev.value += token.value;
    } else {
      merged.push({ ...token });
    }
  }
  return merged;
}

/**
 * Computes a word-and-whitespace-preserving LCS diff.
 * Trims common prefix/suffix first to keep the DP matrix compact for long blogs.
 */
export function computeWordDiff(original: string, revised: string): DiffToken[] {
  if (original === revised) {
    return original ? [{ type: "equal", value: original }] : [];
  }

  const a = tokenizeForDiff(original);
  const b = tokenizeForDiff(revised);

  let prefix = 0;
  while (prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) {
    prefix++;
  }

  let suffix = 0;
  while (
    suffix < a.length - prefix &&
    suffix < b.length - prefix &&
    a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
  ) {
    suffix++;
  }

  const midA = a.slice(prefix, a.length - suffix);
  const midB = b.slice(prefix, b.length - suffix);

  const tokens: DiffToken[] = [];
  if (prefix > 0) {
    tokens.push({ type: "equal", value: a.slice(0, prefix).join("") });
  }

  const n = midA.length;
  const m = midB.length;

  // Guard against quadratic blow-up on huge pastes (> ~600 changed tokens each side)
  if (n * m > 360_000) {
    if (n > 0) tokens.push({ type: "removed", value: midA.join("") });
    if (m > 0) tokens.push({ type: "added", value: midB.join("") });
  } else {
    const dp: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));

    for (let i = n - 1; i >= 0; i--) {
      const row = dp[i];
      const nextRow = dp[i + 1];
      for (let j = m - 1; j >= 0; j--) {
        if (midA[i] === midB[j]) {
          row[j] = nextRow[j + 1] + 1;
        } else {
          row[j] = nextRow[j] >= row[j + 1] ? nextRow[j] : row[j + 1];
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (midA[i] === midB[j]) {
        tokens.push({ type: "equal", value: midA[i] });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        tokens.push({ type: "removed", value: midA[i] });
        i++;
      } else {
        tokens.push({ type: "added", value: midB[j] });
        j++;
      }
    }
    while (i < n) {
      tokens.push({ type: "removed", value: midA[i++] });
    }
    while (j < m) {
      tokens.push({ type: "added", value: midB[j++] });
    }
  }

  if (suffix > 0) {
    tokens.push({ type: "equal", value: a.slice(a.length - suffix).join("") });
  }

  return coalesce(tokens);
}
