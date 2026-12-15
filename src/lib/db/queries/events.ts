import { and, count, eq, gte, isNotNull, isNull, sql } from "drizzle-orm";
import { db, events, rules } from "@/lib/db";

// See planning/01-prd.md#4-data-model and CL-005

type EventInsert = typeof events.$inferInsert;
type EventOutcome = (typeof events.$inferSelect)["outcome"];

export type InsertEventResult =
  | { status: "inserted"; id: number }
  | { status: "already_handled" }
  | { status: "duplicate_commenter" };

function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } } | null;
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export async function commentIdExists(commentId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: events.id })
    .from(events)
    .where(eq(events.commentId, commentId))
    .limit(1);
  return Boolean(row);
}

export async function insertEvent(
  values: EventInsert,
): Promise<InsertEventResult> {
  try {
    const [row] = await db
      .insert(events)
      .values(values)
      .returning({ id: events.id });
    if (!row) throw new Error("insert returned no row");
    return { status: "inserted", id: row.id };
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    if (await commentIdExists(values.commentId)) {
      return { status: "already_handled" };
    }
    return { status: "duplicate_commenter" };
  }
}

export async function setOutcome(
  id: number,
  outcome: EventOutcome,
  extra: Partial<
    Pick<EventInsert, "failureReason" | "metaError" | "dmSentAt">
  > = {},
): Promise<void> {
  await db
    .update(events)
    .set({ outcome, ...extra })
    .where(eq(events.id, id));
}

export async function setPublicReplyStatus(
  id: number,
  status: string,
): Promise<void> {
  await db
    .update(events)
    .set({ publicReplyStatus: status })
    .where(eq(events.id, id));
}

export async function countPrivateRepliesSince(since: Date): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(events)
    .where(and(isNotNull(events.dmSentAt), gte(events.dmSentAt, since)));
  return row?.n ?? 0;
}

const SEND_LOCK_KEY = 750750;

export async function reserveSend(
  eventId: number,
  limit: number,
  since: Date,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${SEND_LOCK_KEY})`);
    const [row] = await tx
      .select({ n: count() })
      .from(events)
      .where(and(isNotNull(events.dmSentAt), gte(events.dmSentAt, since)));
    if ((row?.n ?? 0) >= limit) return false;
    await tx
      .update(events)
      .set({ dmSentAt: new Date() })
      .where(eq(events.id, eventId));
    return true;
  });
}

export async function getActiveRuleForSend(ruleId: number) {
  const [row] = await db
    .select()
    .from(rules)
    .where(
      and(
        eq(rules.id, ruleId),
        eq(rules.active, true),
        isNull(rules.deletedAt),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function setLastPublicReplyIdx(
  ruleId: number,
  idx: number,
): Promise<void> {
  await db
    .update(rules)
    .set({ lastPublicReplyIdx: idx })
    .where(eq(rules.id, ruleId));
}

export async function setupProgress(): Promise<{
  commented: boolean;
  delivered: boolean;
}> {
  const [row] = await db
    .select({
      commented: sql<boolean>`count(*) > 0`,
      delivered: sql<boolean>`count(*) filter (where ${events.outcome} in ('sent','unlocked')) > 0`,
    })
    .from(events);
  return {
    commented: row?.commented ?? false,
    delivered: row?.delivered ?? false,
  };
}
