import {
  setLastPublicReplyIdx,
  setPublicReplyStatus,
} from "@/lib/db/queries/events";
import { replyToComment } from "@/lib/meta/client";

// See planning/01-prd.md#f-007-public-reply-mvp

export function pickVariantIndex(
  variants: readonly string[],
  lastIdx: number | null,
): number {
  if (variants.length <= 1) return 0;
  let idx = Math.floor(Math.random() * variants.length);
  if (idx === lastIdx) idx = (idx + 1) % variants.length;
  return idx;
}

export async function postPublicReply(args: {
  token: string;
  eventId: number;
  ruleId: number;
  commentId: string;
  variants: readonly string[];
  lastIdx: number | null;
}): Promise<void> {
  const usable = args.variants
    .map((text, index) => ({ text, index }))
    .filter((v) => v.text.trim() !== "");
  if (usable.length === 0) {
    await setPublicReplyStatus(args.eventId, "skipped_no_variants");
    return;
  }
  const texts = usable.map((v) => v.text);
  const lastPos = usable.findIndex((v) => v.index === args.lastIdx);
  const pos = pickVariantIndex(texts, lastPos === -1 ? null : lastPos);
  const chosen = usable[pos];
  if (!chosen) return;

  const result = await replyToComment(args.token, args.commentId, chosen.text);
  if (result.ok) {
    await setLastPublicReplyIdx(args.ruleId, chosen.index);
    await setPublicReplyStatus(args.eventId, "sent");
    return;
  }
  const { code, message } = result.error;
  await setPublicReplyStatus(
    args.eventId,
    `failed: ${code ?? "n/a"} ${message}`.slice(0, 300),
  );
}
