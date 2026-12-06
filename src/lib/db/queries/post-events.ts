import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { db, events, rules } from "@/lib/db";

// See planning/01-prd.md#f-009 and planning/decisions.md#D-022

export const EVENTS_PAGE_SIZE = 50;

export const OUTCOME_FILTERS = [
  "all",
  "delivered",
  "gate_pending",
  "gate_exhausted",
  "failed",
  "skipped",
] as const;

export type OutcomeFilter = (typeof OUTCOME_FILTERS)[number];

type EventOutcome = Exclude<
  (typeof events.$inferSelect)["outcome"],
  "processing"
>;

const FILTER_OUTCOMES: Record<Exclude<OutcomeFilter, "all">, EventOutcome[]> = {
  delivered: ["sent", "unlocked"],
  gate_pending: ["gate_pending"],
  gate_exhausted: ["gate_exhausted"],
  failed: ["failed"],
  skipped: ["skipped_duplicate", "skipped_rate_limit", "skipped_expired"],
};

export function parseOutcomeFilter(
  value: string | string[] | undefined,
): OutcomeFilter {
  const found = OUTCOME_FILTERS.find((item) => item === value);
  return found ?? "all";
}

export function parsePage(value: string | string[] | undefined): number {
  const n = typeof value === "string" ? Number.parseInt(value, 10) : 1;
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 10_000) : 1;
}

export type PostEvent = {
  id: number;
  username: string | null;
  commentText: string | null;
  commentedAt: Date;
  outcome: EventOutcome;
  failureReason: string | null;
  clicked: boolean;
};

export type PostEventPage = {
  events: PostEvent[];
  hasNext: boolean;
};

export async function listPostEvents(
  mediaId: string,
  filter: OutcomeFilter,
  page: number,
): Promise<PostEventPage> {
  const where =
    filter === "all"
      ? and(eq(events.mediaId, mediaId), ne(events.outcome, "processing"))
      : and(
          eq(events.mediaId, mediaId),
          inArray(events.outcome, FILTER_OUTCOMES[filter]),
        );
  const rows = await db
    .select({
      id: events.id,
      username: events.commenterUsername,
      commentText: events.commentText,
      commentedAt: events.commentedAt,
      outcome: events.outcome,
      failureReason: events.failureReason,
      clicked: sql<boolean>`exists (select 1 from autoreply.clicks c where c.event_id = ${events.id})`,
    })
    .from(events)
    .where(where)
    .orderBy(desc(events.commentedAt), desc(events.id))
    .limit(EVENTS_PAGE_SIZE + 1)
    .offset((page - 1) * EVENTS_PAGE_SIZE);
  return {
    events: rows.slice(0, EVENTS_PAGE_SIZE) as PostEvent[],
    hasNext: rows.length > EVENTS_PAGE_SIZE,
  };
}

export type PostRuleSnapshot = {
  mediaCaption: string | null;
  mediaPermalink: string | null;
  mediaThumbnailUrl: string | null;
  mediaType: string | null;
  keywords: string[];
  active: boolean;
  deleted: boolean;
};

export async function getLatestRuleSnapshot(
  mediaId: string,
): Promise<PostRuleSnapshot | null> {
  const [row] = await db
    .select()
    .from(rules)
    .where(eq(rules.mediaId, mediaId))
    .orderBy(sql`${rules.deletedAt} is not null`, desc(rules.id))
    .limit(1);
  if (!row) return null;
  return {
    mediaCaption: row.mediaCaption,
    mediaPermalink: row.mediaPermalink,
    mediaThumbnailUrl: row.mediaThumbnailUrl,
    mediaType: row.mediaType,
    keywords: row.keywords,
    active: row.active,
    deleted: row.deletedAt !== null,
  };
}
