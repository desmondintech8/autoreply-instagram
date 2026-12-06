import { createAlert, HOUR_MS } from "@/lib/alerts/rows";
import { countPrivateRepliesSince } from "@/lib/db/queries/events";

// See planning/01-prd.md#f-008-dedup-and-meta-limits-mvp and CL-007

export const PRIVATE_REPLY_LIMIT = 750;
export const COMMENT_MAX_AGE_MS = 7 * 24 * HOUR_MS;

export async function isRateLimited(): Promise<boolean> {
  const since = new Date(Date.now() - HOUR_MS);
  return (await countPrivateRepliesSince(since)) >= PRIVATE_REPLY_LIMIT;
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
