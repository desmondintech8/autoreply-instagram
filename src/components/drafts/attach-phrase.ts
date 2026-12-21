import type { MatchMode } from "@/lib/rules/types";

// See planning/01-prd.md#f-022 and planning/decisions.md#D-045

export const MAX_ATTACH_PHRASE_LENGTH = 100;

export function resolveAttachPhrase(
  attachPhrase: string,
  keywords: readonly string[],
): string {
  return attachPhrase.trim() || (keywords[0] ?? "").trim();
}

export function attachPhraseError(
  attachPhrase: string,
  matchMode: MatchMode,
): string | null {
  const phrase = attachPhrase.trim();
  if (matchMode === "regex" && phrase === "") {
    return "add a caption phrase. a regex can't be used as one.";
  }
  if (phrase.length > MAX_ATTACH_PHRASE_LENGTH) {
    return `keep it under ${MAX_ATTACH_PHRASE_LENGTH} characters`;
  }
  return null;
}
