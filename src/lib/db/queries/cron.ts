import { and, eq, isNull, lt, min, sql } from "drizzle-orm";
import {
  db,
  events,
  igAccount,
  loginAttempts,
  rules,
  webhookLog,
} from "@/lib/db";

export async function failStuckProcessing(olderThan: Date): Promise<number> {
  const rows = await db
    .update(events)
    .set({ outcome: "failed", failureReason: "stuck_processing" })
    .where(
      and(eq(events.outcome, "processing"), lt(events.createdAt, olderThan)),
    )
    .returning({ id: events.id });
  return rows.length;
}

export async function purgeWebhookLog(olderThan: Date): Promise<number> {
  const rows = await db
    .delete(webhookLog)
    .where(lt(webhookLog.receivedAt, olderThan))
    .returning({ id: webhookLog.id });
  return rows.length;
}

export async function purgeLoginAttempts(olderThan: Date): Promise<number> {
  const rows = await db
    .delete(loginAttempts)
    .where(lt(loginAttempts.attemptedAt, olderThan))
    .returning({ id: loginAttempts.id });
  return rows.length;
}

export async function saveRefreshedToken(
  accountId: number,
  accessTokenEnc: string,
  expiresAt: Date,
) {
  await db
    .update(igAccount)
    .set({
      accessTokenEnc,
      tokenExpiresAt: expiresAt,
      lastRefreshAt: new Date(),
      lastRefreshError: null,
    })
    .where(eq(igAccount.id, accountId));
}

export async function saveRefreshError(accountId: number, error: string) {
  await db
    .update(igAccount)
    .set({ lastRefreshError: error.slice(0, 500) })
    .where(eq(igAccount.id, accountId));
}

export async function activeRulesSince(): Promise<{
  count: number;
  oldest: Date | null;
}> {
  const [row] = await db
    .select({
      count: sql<number>`count(*)::int`,
      oldest: min(rules.createdAt),
    })
    .from(rules)
    .where(and(eq(rules.active, true), isNull(rules.deletedAt)));
  return { count: row?.count ?? 0, oldest: row?.oldest ?? null };
}
