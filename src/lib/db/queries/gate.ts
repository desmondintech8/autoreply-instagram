import { and, eq, sql } from "drizzle-orm";
import { db, events, rules } from "@/lib/db";

// See planning/01-prd.md#f-006-dm-delivery-and-follow-gate-mvp and CL-002 to CL-004

export const MAX_GATE_CHECKS = 3;

export async function getGateEvent(eventId: number) {
  const [row] = await db
    .select({
      id: events.id,
      ruleId: events.ruleId,
      outcome: events.outcome,
      commenterIgsid: events.commenterIgsid,
      gateChecks: events.gateChecks,
      linkCode: events.linkCode,
      dmText: rules.dmText,
      buttonLabel: rules.buttonLabel,
    })
    .from(events)
    .innerJoin(rules, eq(rules.id, events.ruleId))
    .where(eq(events.id, eventId))
    .limit(1);
  return row ?? null;
}

export async function claimPostback(
  eventId: number,
  mid: string | undefined,
): Promise<boolean> {
  if (!mid) return true;
  const rows = await db
    .update(events)
    .set({ lastPostbackMid: mid })
    .where(
      and(
        eq(events.id, eventId),
        eq(events.outcome, "gate_pending"),
        sql`${events.lastPostbackMid} IS DISTINCT FROM ${mid}`,
      ),
    )
    .returning({ id: events.id });
  return rows.length > 0;
}

export async function claimUnlock(
  eventId: number,
  seenChecks: number,
): Promise<boolean> {
  const rows = await db
    .update(events)
    .set({ outcome: "unlocked", unlockedAt: new Date(), failureReason: null })
    .where(
      and(
        eq(events.id, eventId),
        eq(events.outcome, "gate_pending"),
        eq(events.gateChecks, seenChecks),
      ),
    )
    .returning({ id: events.id });
  return rows.length > 0;
}

export async function failUnlock(
  eventId: number,
  metaError: string,
): Promise<void> {
  await db
    .update(events)
    .set({
      outcome: "failed",
      unlockedAt: null,
      failureReason: "meta_error",
      metaError,
    })
    .where(and(eq(events.id, eventId), eq(events.outcome, "unlocked")));
}

export async function recordFailedCheck(
  eventId: number,
  seenChecks: number,
): Promise<{ checks: number; exhausted: boolean } | null> {
  const next = seenChecks + 1;
  const exhausted = next >= MAX_GATE_CHECKS;
  const rows = await db
    .update(events)
    .set({
      gateChecks: next,
      failureReason: null,
      ...(exhausted ? { outcome: "gate_exhausted" as const } : {}),
    })
    .where(
      and(
        eq(events.id, eventId),
        eq(events.outcome, "gate_pending"),
        eq(events.gateChecks, seenChecks),
      ),
    )
    .returning({ checks: events.gateChecks });
  const row = rows[0];
  return row ? { checks: row.checks, exhausted } : null;
}

export async function markStatusUnavailable(eventId: number): Promise<void> {
  await db
    .update(events)
    .set({ failureReason: "follow_status_unavailable" })
    .where(and(eq(events.id, eventId), eq(events.outcome, "gate_pending")));
}

export async function recordGateMetaError(
  eventId: number,
  metaError: string,
): Promise<void> {
  await db.update(events).set({ metaError }).where(eq(events.id, eventId));
}
