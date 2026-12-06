"use server";

import { redirect } from "next/navigation";
import {
  applySlowDown,
  currentIpHash,
  recordSuccess,
  reserveAttempt,
} from "@/lib/auth/lockout";
import { hasOwnerSession, startSession } from "@/lib/auth/session";
import { verifyPassword } from "@/lib/crypto/password-hash";
import { safeEqual } from "@/lib/crypto/safe-equal";
import { getAuthEnv, getSetupErrors } from "@/lib/env";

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
  const state = await reserveAttempt(ipHash);
  if (state.locked || state.attemptId === undefined) {
    return { error: "locked", username };
  }
  if (state.slowDown) await applySlowDown();

  const env = getAuthEnv();
  const userOk = safeEqual(username, env.OWNER_USERNAME);
  const passOk = await verifyPassword(password, env.OWNER_PASSWORD_HASH);
  if (!(userOk && passOk)) {
    return { error: "invalid", username };
  }

  await recordSuccess(state.attemptId);
  await startSession();
  redirect("/");
}

export async function redirectIfSignedIn() {
  if (getSetupErrors().length === 0 && (await hasOwnerSession())) redirect("/");
}
