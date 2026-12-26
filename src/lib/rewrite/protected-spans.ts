export interface ProtectedResult {
  text: string;
  restore: (value: string) => string;
  count: number;
  tokens: string[];
  originals: string[];
}

const PROTECTED_REGEX =
  /```[\s\S]*?```|`[^`\n]+`|https?:\/\/[^\s)>"']+|"[^"\n]{2,120}"/g;

const PROTECTED_WITH_FACTS_REGEX =
  /```[\s\S]*?```|`[^`\n]+`|https?:\/\/[^\s)>"']+|"[^"\n]{2,120}"|\$\d+(?:,\d{3})*(?:\.\d+)?[KMBkmb]?|\b\d+(?:\.\d+)?%|\bv?\d+\.\d+(?:\.\d+)?\b|\b\d+(?:,\d{3})+(?:\.\d+)?\b/g;

/**
 * Temporarily swaps code blocks, inline code, URLs, and direct quotes with
 * inert sentinel tokens so stylistic rules never mutate technical literals.
 */
export function maskProtectedSpans(
  input: string,
  options?: { includeNumericFacts?: boolean },
): ProtectedResult {
  const placeholders: string[] = [];
  const tokens: string[] = [];
  const regex = options?.includeNumericFacts ? PROTECTED_WITH_FACTS_REGEX : PROTECTED_REGEX;

  const text = input.replace(regex, (match) => {
    const token = `__CDX_LOCK_${placeholders.length}__`;
    placeholders.push(match);
    tokens.push(token);
    return token;
  });

  return {
    text,
    count: placeholders.length,
    tokens,
    originals: [...placeholders],
    restore(value: string) {
      return value.replace(/__CDX_LOCK_(\d+)__/g, (_, indexText) => {
        const idx = Number(indexText);
        return placeholders[idx] ?? "";
      });
    },
  };
}
