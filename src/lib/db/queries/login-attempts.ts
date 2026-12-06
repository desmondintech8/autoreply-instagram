import { and, count, eq, gte, lt } from "drizzle-orm";
import { db, loginAttempts } from "@/lib/db";

// See planning/01-prd.md#f-001-owner-sign-in-mvp (F-001.1d)

export async function countIpFailuresSince(ipHash: string, since: Date) {
  const [row] = await db
    .select({ n: count() })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.ipHash, ipHash),
        eq(loginAttempts.success, false),
        gte(loginAttempts.attemptedAt, since),
      ),
    );
  return row?.n ?? 0;
}

export async function countGlobalFailuresSince(since: Date) {
  const [row] = await db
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

export async function recordLoginAttempt(ipHash: string, success: boolean) {
  await db.insert(loginAttempts).values({ ipHash, success });
}

export async function purgeLoginAttemptsBefore(before: Date) {
  await db.delete(loginAttempts).where(lt(loginAttempts.attemptedAt, before));
}
