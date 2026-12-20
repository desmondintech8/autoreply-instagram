import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { db, events, rules } from "@/lib/db";
import { COMMENT_MAX_AGE_MS } from "@/lib/pipeline/limits";
import { canRetry } from "./events";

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
  metaError: string | null;
  clicked: boolean;
  firstClickAt: Date | null;
  publicReplyStatus: string | null;
  retriable: boolean;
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
      metaError: events.metaError,
      clicked: sql<boolean>`exists (select 1 from autoreply.clicks c where c.event_id = ${sql.raw("autoreply.events.id")})`,
      firstClickAt: sql<Date | null>`(select min(c.clicked_at) from autoreply.clicks c where c.event_id = ${sql.raw("autoreply.events.id")})`,
      publicReplyStatus: events.publicReplyStatus,
    })
    .from(events)
    .where(where)
    .orderBy(desc(events.commentedAt), desc(events.id))
    .limit(EVENTS_PAGE_SIZE + 1)
    .offset((page - 1) * EVENTS_PAGE_SIZE);
  return {
    events: rows.slice(0, EVENTS_PAGE_SIZE).map((row) => ({
      ...row,
      firstClickAt: row.firstClickAt ? new Date(row.firstClickAt) : null,
      retriable: canRetry(
        row.outcome,
        row.failureReason,
        row.commentedAt,
        COMMENT_MAX_AGE_MS,
      ),
    })) as PostEvent[],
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

export async function countOutcomeFilters(
  mediaId: string,
): Promise<Record<OutcomeFilter, number>> {
  const rows = await db
    .select({ outcome: events.outcome, n: sql<number>`count(*)::int` })
    .from(events)
    .where(and(eq(events.mediaId, mediaId), ne(events.outcome, "processing")))
    .groupBy(events.outcome);
  const counts: Record<OutcomeFilter, number> = {
    all: 0,
    delivered: 0,
    gate_pending: 0,
    gate_exhausted: 0,
    failed: 0,
    skipped: 0,
  };
  for (const row of rows) {
    counts.all += row.n;
    for (const key of Object.keys(FILTER_OUTCOMES) as Exclude<
      OutcomeFilter,
      "all"
    >[]) {
      if ((FILTER_OUTCOMES[key] as string[]).includes(row.outcome)) {
        counts[key] += row.n;
      }
    }
  }
  return counts;
}

export type LeadRow = {
  username: string | null;
  commentText: string | null;
  commentedAt: Date;
  mediaId: string;
  caption: string | null;
  permalink: string | null;
  outcome: string;
  dmSentAt: Date | null;
  firstClickAt: Date | null;
};

export async function listLeads(mediaId?: string): Promise<LeadRow[]> {
  const rows = await db
    .select({
      username: events.commenterUsername,
      commentText: events.commentText,
      commentedAt: events.commentedAt,
      mediaId: events.mediaId,
      caption: rules.mediaCaption,
      permalink: rules.mediaPermalink,
      outcome: events.outcome,
      dmSentAt: events.dmSentAt,
      firstClickAt: sql<Date | null>`(select min(c.clicked_at) from autoreply.clicks c where c.event_id = ${sql.raw("autoreply.events.id")})`,
    })
    .from(events)
    .leftJoin(rules, eq(rules.id, events.ruleId))
    .where(
      mediaId
        ? and(eq(events.mediaId, mediaId), ne(events.outcome, "processing"))
        : ne(events.outcome, "processing"),
    )
    .orderBy(desc(events.commentedAt), desc(events.id))
    .limit(50_000);
  return rows.map((row) => ({
    ...row,
    firstClickAt: row.firstClickAt ? new Date(row.firstClickAt) : null,
  }));
}
