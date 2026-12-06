import { ipAddress } from "@vercel/functions";
import { headers } from "next/headers";
import { hashIp } from "@/lib/crypto/ip-hash";
import { db } from "@/lib/db";
import {
  countGlobalFailuresSince,
  insertPendingAttempt,
  listIpFailureTimesSince,
  lockIpHash,
  markAttemptSuccess,
} from "@/lib/db/queries/login-attempts";
import { getCoreEnv } from "@/lib/env";

// See planning/decisions.md#D-013

const WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;
const IP_MAX_FAILS = 5;
const GLOBAL_SLOWDOWN_ABOVE = 20;
const SLOWDOWN_MS = 2000;

export async function currentIpHash() {
  const h = await headers();
  const ip = ipAddress(h) ?? h.get("x-real-ip") ?? "unknown";
  return hashIp(ip, getCoreEnv().IP_HASH_SALT);
}

export type LockState = { locked: boolean; slowDown: boolean };

export function lockedUntil(failureTimes: Date[]): number | undefined {
  let windowStart = 0;
  let inWindow = 0;
  let lockEnd: number | undefined;
  for (const t of failureTimes) {
    const at = t.getTime();
    if (lockEnd !== undefined) {
      if (at < lockEnd) continue;
      lockEnd = undefined;
      inWindow = 0;
    }
    if (inWindow === 0 || at - windowStart > WINDOW_MS) {
      windowStart = at;
      inWindow = 0;
    }
    inWindow += 1;
    if (inWindow >= IP_MAX_FAILS) {
      lockEnd = at + LOCK_MS;
      inWindow = 0;
    }
  }
  return lockEnd;
}

// Reserves an attempt (counted as a failure) under a per-IP advisory lock.
export async function reserveAttempt(
  ipHash: string,
): Promise<LockState & { attemptId?: number }> {
  const now = Date.now();
  return db.transaction(async (tx) => {
    await lockIpHash(ipHash, tx);
    const [times, globalFails] = await Promise.all([
      listIpFailureTimesSince(ipHash, new Date(now - WINDOW_MS - LOCK_MS), tx),
      countGlobalFailuresSince(new Date(now - WINDOW_MS), tx),
    ]);
    const end = lockedUntil(times);
    const slowDown = globalFails > GLOBAL_SLOWDOWN_ABOVE;
    if (end !== undefined && end > now) return { locked: true, slowDown };
    const attemptId = await insertPendingAttempt(ipHash, tx);
    return { locked: false, slowDown, attemptId };
  });
}

export function applySlowDown() {
  return new Promise<void>((resolve) => setTimeout(resolve, SLOWDOWN_MS));
}

export async function recordSuccess(attemptId: number) {
  await markAttemptSuccess(attemptId);
}
