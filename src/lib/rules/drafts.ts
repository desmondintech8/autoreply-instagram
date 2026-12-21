import type { DraftRecord } from "@/lib/db/queries/rules";
import { normalize } from "./normalize";

// See planning/01-prd.md#f-022 and planning/decisions.md#D-038, D-003, D-044

export type DraftLike = Pick<
  DraftRecord,
  "id" | "attachPhrase" | "createdAt" | "active"
>;

export function pickDraftForPost<T extends DraftLike>(
  drafts: readonly T[],
  caption: string | null,
  postedAt: Date | null,
): T | null {
  if (!caption || !postedAt) return null;
  const text = normalize(caption);
  const sorted = [...drafts].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime() || a.id - b.id,
  );
  for (const draft of sorted) {
    if (!draft.active) continue;
    if (draft.createdAt.getTime() >= postedAt.getTime()) continue;
    const phrase = normalize(draft.attachPhrase);
    if (phrase !== "" && text.includes(phrase)) return draft;
  }
  return null;
}

const WORD_CHAR = /[\p{L}\p{N}]/u;

function isWordChar(ch: string | undefined): boolean {
  return ch !== undefined && WORD_CHAR.test(ch);
}

function wordAround(text: string, start: number, end: number): string {
  let from = start;
  let to = end;
  while (from > 0 && isWordChar(text[from - 1])) from--;
  while (to < text.length && isWordChar(text[to])) to++;
  return text.slice(from, to);
}

export type PhraseHit = {
  found: boolean;
  insideLongerWord: boolean;
  word: string | null;
};

export function findPhrase(caption: string, attachPhrase: string): PhraseHit {
  const text = normalize(caption);
  const phrase = normalize(attachPhrase);
  if (phrase === "")
    return { found: false, insideLongerWord: false, word: null };
  let first: number | null = null;
  let at = text.indexOf(phrase);
  while (at >= 0) {
    if (first === null) first = at;
    const end = at + phrase.length;
    const standalone =
      !(isWordChar(phrase[0]) && isWordChar(text[at - 1])) &&
      !(isWordChar(phrase[phrase.length - 1]) && isWordChar(text[end]));
    if (standalone)
      return { found: true, insideLongerWord: false, word: phrase };
    at = text.indexOf(phrase, at + 1);
  }
  if (first === null)
    return { found: false, insideLongerWord: false, word: null };
  return {
    found: true,
    insideLongerWord: true,
    word: wordAround(text, first, first + phrase.length),
  };
}

export type CaptionCheckRow<T extends DraftLike> = {
  draft: T;
  hit: PhraseHit;
};

export type CaptionCheck<T extends DraftLike> = {
  attaches: T | null;
  rows: CaptionCheckRow<T>[];
};

export function checkCaption<T extends DraftLike>(
  drafts: readonly T[],
  caption: string,
  now: Date,
): CaptionCheck<T> {
  const postedAt = new Date(now.getTime() + 1);
  return {
    attaches: pickDraftForPost(drafts, caption, postedAt),
    rows: drafts.map((draft) => ({
      draft,
      hit: findPhrase(caption, draft.attachPhrase),
    })),
  };
}
