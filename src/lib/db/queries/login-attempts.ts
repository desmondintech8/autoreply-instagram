import { and, asc, count, eq, gte, lt, sql } from "drizzle-orm";
import { db, loginAttempts } from "@/lib/db";

// See planning/01-prd.md#f-001-owner-sign-in-mvp (F-001.1d)

type Executor = Pick<typeof db, "select" | "insert" | "update" | "execute">;

export async function listIpFailureTimesSince(
  ipHash: string,
  since: Date,
  executor: Executor = db,
) {
  const rows = await executor
    .select({ at: loginAttempts.attemptedAt })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.ipHash, ipHash),
        eq(loginAttempts.success, false),
        gte(loginAttempts.attemptedAt, since),
      ),
    )
    .orderBy(asc(loginAttempts.attemptedAt));
  return rows.map((r) => r.at);
}

export async function countGlobalFailuresSince(
  since: Date,
  executor: Executor = db,
) {
  const [row] = await executor
    .select({ n: count() })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.success, false),
        gte(loginAttempts.attemptedAt, since),
      ),
    );
  return row?.n ?? 0;
}

export async function lockIpHash(ipHash: string, executor: Executor = db) {
  await executor.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${ipHash}, 0))`,
  );
}

export async function insertPendingAttempt(
  ipHash: string,
  executor: Executor = db,
) {
  const [row] = await executor
    .insert(loginAttempts)
    .values({ ipHash, success: false })
    .returning({ id: loginAttempts.id });
  return row?.id as number;
}

export async function markAttemptSuccess(id: number) {
  await db
    .update(loginAttempts)
    .set({ success: true })
    .where(eq(loginAttempts.id, id));
}

export async function purgeLoginAttemptsBefore(before: Date) {
  await db.delete(loginAttempts).where(lt(loginAttempts.attemptedAt, before));
}
