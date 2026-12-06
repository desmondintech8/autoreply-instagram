import { ipAddress } from "@vercel/functions";
import { headers } from "next/headers";
import { hashIp } from "@/lib/crypto/ip-hash";
import {
  countGlobalFailuresSince,
  countIpFailuresSince,
  recordLoginAttempt,
} from "@/lib/db/queries/login-attempts";
import { getEnv } from "@/lib/env";

// See planning/decisions.md#D-013

const WINDOW_MS = 15 * 60 * 1000;
const IP_MAX_FAILS = 5;
const GLOBAL_SLOWDOWN_ABOVE = 20;
const SLOWDOWN_MS = 2000;

export async function currentIpHash() {
  const h = await headers();
  const ip = ipAddress(h) ?? h.get("x-real-ip") ?? "unknown";
  return hashIp(ip, getEnv().IP_HASH_SALT);
}

export type LockState = { locked: boolean; slowDown: boolean };

export async function checkLockout(ipHash: string): Promise<LockState> {
  const since = new Date(Date.now() - WINDOW_MS);
  const [ipFails, globalFails] = await Promise.all([
    countIpFailuresSince(ipHash, since),
    countGlobalFailuresSince(since),
  ]);
  return {
    locked: ipFails >= IP_MAX_FAILS,
    slowDown: globalFails > GLOBAL_SLOWDOWN_ABOVE,
  };
}

export function applySlowDown() {
  return new Promise<void>((resolve) => setTimeout(resolve, SLOWDOWN_MS));
}

export async function recordFailure(ipHash: string) {
  await recordLoginAttempt(ipHash, false);
}

export async function recordSuccess(ipHash: string) {
  await recordLoginAttempt(ipHash, true);
}
