import { eq } from "drizzle-orm";
import { DAY_MS } from "@/lib/alerts/rows";
import { decryptToken, encryptToken } from "@/lib/crypto/token-cipher";
import { db, igAccount } from "@/lib/db";
import { getAccount } from "@/lib/db/queries/account";
import { getEnv } from "@/lib/env";
import { getMe, subscribeApp } from "./client";

// See planning/01-prd.md#f-002-connect-instagram-account-mvp

const LONG_LIVED_DAYS = 60;

export type AccountSummary = {
  igUserId: string;
  username: string;
  last4: string | null;
  tokenExpiresAt: Date | null;
  lastRefreshAt: Date | null;
  lastRefreshError: string | null;
  webhookLastSeenAt: Date | null;
};

export type ConnectResult =
  | {
      ok: true;
      username: string;
      igUserId: string;
      last4: string;
      subscribeError: string | null;
    }
  | { ok: false; reason: "needs_confirm" }
  | { ok: false; reason: "rejected" | "failed"; message: string };

export async function getAccountSummary(): Promise<AccountSummary | null> {
  const account = await getAccount();
  if (!account) return null;
  let last4: string | null = null;
  try {
    last4 = decryptToken(
      account.accessTokenEnc,
      getEnv().TOKEN_ENCRYPTION_KEY,
    ).slice(-4);
  } catch {
    last4 = null;
  }
  return {
    igUserId: account.igUserId,
    username: account.username,
    last4,
    tokenExpiresAt: account.tokenExpiresAt,
    lastRefreshAt: account.lastRefreshAt,
    lastRefreshError: account.lastRefreshError,
    webhookLastSeenAt: account.webhookLastSeenAt,
  };
}

export async function connectAccount(
  token: string,
  confirmReplace: boolean,
): Promise<ConnectResult> {
  const existing = await getAccount();
  if (existing && !confirmReplace)
    return { ok: false, reason: "needs_confirm" };

  const me = await getMe(token);
  if (!me.ok) {
    return { ok: false, reason: "rejected", message: me.error.message };
  }
  const igUserId = me.data.user_id ?? me.data.id;
  if (!igUserId || !me.data.username) {
    return {
      ok: false,
      reason: "failed",
      message: "instagram returned no account id or username",
    };
  }

  const sub = await subscribeApp(token);
  const values = {
    igUserId,
    username: me.data.username,
    accessTokenEnc: encryptToken(token, getEnv().TOKEN_ENCRYPTION_KEY),
    tokenExpiresAt: new Date(Date.now() + LONG_LIVED_DAYS * DAY_MS),
    lastRefreshAt: new Date(),
    lastRefreshError: null,
  };
  if (existing) {
    await db.update(igAccount).set(values).where(eq(igAccount.id, existing.id));
  } else {
    await db.insert(igAccount).values(values);
  }

  return {
    ok: true,
    username: me.data.username,
    igUserId,
    last4: token.slice(-4),
    subscribeError: sub.ok ? null : sub.error.message,
  };
}

export async function retrySubscribe(): Promise<
  { ok: true } | { ok: false; message: string }
> {
  const account = await getAccount();
  if (!account) return { ok: false, message: "no account connected" };
  try {
    const token = decryptToken(
      account.accessTokenEnc,
      getEnv().TOKEN_ENCRYPTION_KEY,
    );
    const sub = await subscribeApp(token);
    return sub.ok ? { ok: true } : { ok: false, message: sub.error.message };
  } catch {
    return { ok: false, message: "couldn't read the stored token" };
  }
}
