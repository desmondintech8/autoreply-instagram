import { and, desc, eq, gte, inArray, ne, sql } from "drizzle-orm";
import { db, events } from "@/lib/db";

// See planning/01-prd.md#f-013-mcp-analytics-server-v1

type EventOutcome = (typeof events.$inferSelect)["outcome"];

const FILTER_OUTCOMES: Record<string, EventOutcome[]> = {
  delivered: ["sent", "unlocked"],
  gate_pending: ["gate_pending"],
  gate_exhausted: ["gate_exhausted"],
  failed: ["failed"],
  skipped: ["skipped_duplicate", "skipped_rate_limit", "skipped_expired"],
};

export const EVENT_FILTERS = [
  "all",
  "delivered",
  "gate_pending",
  "gate_exhausted",
  "failed",
  "skipped",
] as const;

export type McpEventFilter = (typeof EVENT_FILTERS)[number];

export async function listRecentEvents(
  mediaId: string,
  filter: McpEventFilter,
  limit: number,
) {
  const outcomes = filter === "all" ? null : FILTER_OUTCOMES[filter];
  const where = outcomes
    ? and(eq(events.mediaId, mediaId), inArray(events.outcome, outcomes))
    : and(eq(events.mediaId, mediaId), ne(events.outcome, "processing"));
  return db
    .select({
      username: events.commenterUsername,
      commentText: events.commentText,
      commentedAt: events.commentedAt,
      outcome: events.outcome,
      failureReason: events.failureReason,
    })
    .from(events)
    .where(where)
    .orderBy(desc(events.commentedAt), desc(events.id))
    .limit(limit);
}

export async function failureBreakdown(days: number) {
  const since = new Date(Date.now() - days * 86_400_000);
  return db
    .select({
      reason: sql<string>`coalesce(${events.failureReason}, 'unknown')`,
      count: sql<number>`count(*)::int`,
    })
    .from(events)
    .where(and(eq(events.outcome, "failed"), gte(events.commentedAt, since)))
    .groupBy(sql`coalesce(${events.failureReason}, 'unknown')`)
    .orderBy(desc(sql`count(*)`))
    .limit(20);
}
