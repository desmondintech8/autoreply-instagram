"use server";

import { redirect } from "next/navigation";
import {
  applySlowDown,
  checkLockout,
  currentIpHash,
  recordFailure,
  recordSuccess,
} from "@/lib/auth/lockout";
import { hasOwnerSession, startSession } from "@/lib/auth/session";
import { verifyPassword } from "@/lib/crypto/password-hash";
import { safeEqual } from "@/lib/crypto/safe-equal";
import { getEnv, getSetupErrors } from "@/lib/env";

// See planning/01-prd.md#f-001-owner-sign-in-mvp

export type SignInState = {
  error?: "invalid" | "locked" | "setup";
  username?: string;
};

export async function signIn(
  _prev: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");

  if (getSetupErrors().length > 0) return { error: "setup" };

  const ipHash = await currentIpHash();
  const state = await checkLockout(ipHash);
  if (state.locked) return { error: "locked", username };
  if (state.slowDown) await applySlowDown();

  const env = getEnv();
  const userOk = safeEqual(username, env.OWNER_USERNAME);
  const passOk = await verifyPassword(password, env.OWNER_PASSWORD_HASH);
  if (!(userOk && passOk)) {
    await recordFailure(ipHash);
    return { error: "invalid", username };
  }

  await recordSuccess(ipHash);
  await startSession();
  redirect("/");
}

export async function redirectIfSignedIn() {
  if (getSetupErrors().length === 0 && (await hasOwnerSession())) redirect("/");
}
