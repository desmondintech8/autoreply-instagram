import { createAlert, HOUR_MS } from "@/lib/alerts/rows";
import { countMatchedSince, reserveSend } from "@/lib/db/queries/events";

// See planning/01-prd.md#f-008-dedup-and-meta-limits-mvp and CL-007

export const PRIVATE_REPLY_LIMIT = 750;
export const COMMENT_MAX_AGE_MS = 7 * 24 * HOUR_MS;

export async function reserveSendSlot(eventId: number): Promise<boolean> {
  const since = new Date(Date.now() - HOUR_MS);
  return reserveSend(eventId, PRIVATE_REPLY_LIMIT, since);
}

export async function raiseRateLimitAlert(): Promise<void> {
  await createAlert(
    "rate_limit",
    "Private reply limit of 750 per hour reached. New matches are skipped until it clears.",
    HOUR_MS,
  );
}

export function isExpired(commentedAt: Date): boolean {
  return Date.now() - commentedAt.getTime() > COMMENT_MAX_AGE_MS;
}

export const SPIKE_PER_HOUR = 20;

export async function checkPostSpike(
  mediaId: string,
  keyword: string | undefined,
  caption: string | null,
): Promise<void> {
  const n = await countMatchedSince(mediaId, new Date(Date.now() - HOUR_MS));
  if (n < SPIKE_PER_HOUR) return;
  const label = (caption ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  const word = keyword ? keyword.toUpperCase() : "your keyword";
  await createAlert(
    "post_spike",
    `${word} got ${n} matched comments in the last hour${label ? ` on "${label}"` : ""}.`,
    3 * HOUR_MS,
  );
}
