import type { DraftRecord } from "@/lib/db/queries/rules";
import { normalize } from "./normalize";

// See planning/01-prd.md#f-022 and planning/decisions.md#D-038, D-003

export function pickDraftForPost(
  drafts: readonly DraftRecord[],
  caption: string | null,
  postedAt: Date | null,
): DraftRecord | null {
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
