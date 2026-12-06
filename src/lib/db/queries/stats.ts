import { and, eq, gte, sql } from "drizzle-orm";
import { db, events } from "@/lib/db";
import { getEnv } from "@/lib/env";

// See planning/01-prd.md#f-009 and planning/decisions.md#D-022

export type StatsWindow = 7 | 30;

export type Stats = {
  matched: number;
  delivered: number;
  sent: number;
  unlocked: number;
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
  sent: 0,
  unlocked: 0,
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
  sent: sql<number>`count(*) filter (where ${events.outcome} = 'sent')::int`,
  unlocked: sql<number>`count(*) filter (where ${events.outcome} = 'unlocked')::int`,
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
    sent: row.sent,
    unlocked: row.unlocked,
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

export type DailyPoint = {
  day: string;
  matched: number;
  delivered: number;
  uniqueClicks: number;
};

const MAX_DAILY_DAYS = 365;

function dayKey(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function addDays(key: string, n: number): string {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export async function getLifetimeStats(mediaId: string): Promise<Stats> {
  const { mediaId: _mediaId, ...rest } = selection;
  const [row] = await db
    .select(rest)
    .from(events)
    .where(eq(events.mediaId, mediaId));
  return toStats(row);
}

export async function dailySeries(mediaId: string): Promise<DailyPoint[]> {
  const timeZone = getEnv().OWNER_TIMEZONE;
  const result = await db.execute<{
    day: string;
    matched: number;
    delivered: number;
    clicks: number;
  }>(sql`
    select to_char(date_trunc('day', u.ts at time zone ${timeZone}), 'YYYY-MM-DD') as day,
      sum(u.m)::int as matched,
      sum(u.d)::int as delivered,
      sum(u.c)::int as clicks
    from (
      select e.commented_at as ts, 1 as m,
        (case when e.outcome in ('sent','unlocked') then 1 else 0 end) as d,
        0 as c
      from autoreply.events e
      where e.media_id = ${mediaId}
      union all
      select min(k.clicked_at) as ts, 0 as m, 0 as d, 1 as c
      from autoreply.clicks k
      join autoreply.events e on e.id = k.event_id
      where e.media_id = ${mediaId}
      group by k.event_id
    ) u
    group by 1
    order by 1
  `);
  const rows = result.rows;
  if (rows.length === 0) return [];
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const today = dayKey(new Date(), timeZone);
  const first = rows[0].day;
  const lastRow = rows[rows.length - 1].day;
  const last = lastRow.localeCompare(today) > 0 ? lastRow : today;
  let start = first;
  const earliest = addDays(last, -(MAX_DAILY_DAYS - 1));
  if (start < earliest) start = earliest;
  const points: DailyPoint[] = [];
  for (let day = start; day <= last; day = addDays(day, 1)) {
    const r = byDay.get(day);
    points.push({
      day,
      matched: r?.matched ?? 0,
      delivered: r?.delivered ?? 0,
      uniqueClicks: r?.clicks ?? 0,
    });
  }
  return points;
}
