import { and, eq, gte, sql } from "drizzle-orm";
import { db, events } from "@/lib/db";

// See planning/01-prd.md#f-009 and planning/decisions.md#D-022

export type StatsWindow = 7 | 30;

export type Stats = {
  matched: number;
  delivered: number;
  gatePending: number;
  gateExhausted: number;
  failed: number;
  skipped: number;
  skippedDuplicate: number;
  skippedRateLimit: number;
  skippedExpired: number;
  uniqueClicks: number;
};

export const EMPTY_STATS: Stats = {
  matched: 0,
  delivered: 0,
  gatePending: 0,
  gateExhausted: 0,
  failed: 0,
  skipped: 0,
  skippedDuplicate: 0,
  skippedRateLimit: 0,
  skippedExpired: 0,
  uniqueClicks: 0,
};

export function parseWindow(value: string | string[] | undefined): StatsWindow {
  return value === "30" ? 30 : 7;
}

export function clickRate(stats: Pick<Stats, "delivered" | "uniqueClicks">) {
  if (stats.delivered <= 0) return null;
  return stats.uniqueClicks / stats.delivered;
}

export function formatClickRate(
  stats: Pick<Stats, "delivered" | "uniqueClicks">,
): string {
  const rate = clickRate(stats);
  if (rate === null || !Number.isFinite(rate)) return "n/a";
  return `${Math.round(rate * 100)}%`;
}

const selection = {
  mediaId: events.mediaId,
  matched: sql<number>`count(*)::int`,
  delivered: sql<number>`count(*) filter (where ${events.outcome} in ('sent','unlocked'))::int`,
  gatePending: sql<number>`count(*) filter (where ${events.outcome} = 'gate_pending')::int`,
  gateExhausted: sql<number>`count(*) filter (where ${events.outcome} = 'gate_exhausted')::int`,
  failed: sql<number>`count(*) filter (where ${events.outcome} = 'failed')::int`,
  skippedDuplicate: sql<number>`count(*) filter (where ${events.outcome} = 'skipped_duplicate')::int`,
  skippedRateLimit: sql<number>`count(*) filter (where ${events.outcome} = 'skipped_rate_limit')::int`,
  skippedExpired: sql<number>`count(*) filter (where ${events.outcome} = 'skipped_expired')::int`,
  uniqueClicks: sql<number>`count(*) filter (where ${events.outcome} in ('sent','unlocked') and exists (select 1 from autoreply.clicks c where c.event_id = ${sql.raw("autoreply.events.id")}))::int`,
};

type Row = Omit<{ [K in keyof typeof selection]: number }, "mediaId">;

function toStats(row: Row | undefined): Stats {
  if (!row) return { ...EMPTY_STATS };
  const skipped =
    row.skippedDuplicate + row.skippedRateLimit + row.skippedExpired;
  return {
    matched: row.matched,
    delivered: row.delivered,
    gatePending: row.gatePending,
    gateExhausted: row.gateExhausted,
    failed: row.failed,
    skipped,
    skippedDuplicate: row.skippedDuplicate,
    skippedRateLimit: row.skippedRateLimit,
    skippedExpired: row.skippedExpired,
    uniqueClicks: row.uniqueClicks,
  };
}

function since(days: number): Date {
  return new Date(Date.now() - days * 86_400_000);
}

export async function getOverallStats(days: StatsWindow): Promise<Stats> {
  const { mediaId: _mediaId, ...rest } = selection;
  const [row] = await db
    .select(rest)
    .from(events)
    .where(gte(events.commentedAt, since(days)));
  return toStats(row);
}

export async function getPostStats(
  mediaId: string,
  days: StatsWindow,
): Promise<Stats> {
  const { mediaId: _mediaId, ...rest } = selection;
  const [row] = await db
    .select(rest)
    .from(events)
    .where(
      and(eq(events.mediaId, mediaId), gte(events.commentedAt, since(days))),
    );
  return toStats(row);
}

export async function getStatsByPost(
  days: StatsWindow,
): Promise<Map<string, Stats>> {
  const rows = await db
    .select(selection)
    .from(events)
    .where(gte(events.commentedAt, since(days)))
    .groupBy(events.mediaId);
  return new Map(rows.map((row) => [row.mediaId, toStats(row)]));
}
