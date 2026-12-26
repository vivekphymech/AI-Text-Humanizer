export interface ProtectedResult {
  text: string;
  restore: (value: string) => string;
  count: number;
}

const PROTECTED_REGEX =
  /```[\s\S]*?```|`[^`\n]+`|https?:\/\/[^\s)>"']+|"[^"\n]{2,120}"/g;

/**
 * Temporarily swaps code blocks, inline code, URLs, and direct quotes with
 * inert sentinel tokens so stylistic rules never mutate technical literals.
 */
export function maskProtectedSpans(input: string): ProtectedResult {
  const placeholders: string[] = [];

  const text = input.replace(PROTECTED_REGEX, (match) => {
    const token = `__CDX_LOCK_${placeholders.length}__`;
    placeholders.push(match);
    return token;
  });

  return {
    text,
    count: placeholders.length,
    restore(value: string) {
      return value.replace(/__CDX_LOCK_(\d+)__/g, (_, indexText) => {
        const idx = Number(indexText);
        return placeholders[idx] ?? "";
      });
    },
  };
}
