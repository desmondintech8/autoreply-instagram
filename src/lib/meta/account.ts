import { eq } from "drizzle-orm";
import { DAY_MS } from "@/lib/alerts/rows";
import { decryptToken, encryptToken } from "@/lib/crypto/token-cipher";
import { db, igAccount } from "@/lib/db";
import { getAccount } from "@/lib/db/queries/account";
import { getEnv } from "@/lib/env";
import {
  getMe,
  getTokenApp,
  inspectToken,
  listAssignedAccounts,
  subscribeApp,
} from "./client";
import { isInstagramLoginToken } from "./version";

// See planning/01-prd.md#f-002-connect-instagram-account-mvp and planning/decisions.md#D-046

const LONG_LIVED_DAYS = 60;

export type AccountSummary = {
  igUserId: string;
  username: string;
  last4: string | null;
  refreshes: boolean;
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
  let refreshes = true;
  try {
    const token = decryptToken(
      account.accessTokenEnc,
      getEnv().TOKEN_ENCRYPTION_KEY,
    );
    last4 = token.slice(-4);
    refreshes = isInstagramLoginToken(token);
  } catch {
    last4 = null;
  }
  return {
    igUserId: account.igUserId,
    username: account.username,
    last4,
    refreshes,
    tokenExpiresAt: account.tokenExpiresAt,
    lastRefreshAt: account.lastRefreshAt,
    lastRefreshError: account.lastRefreshError,
    webhookLastSeenAt: account.webhookLastSeenAt,
  };
}

type ResolvedAccount =
  | { ok: true; igUserId: string; username: string }
  | { ok: false; reason: "rejected" | "failed"; message: string };

async function resolveAccount(token: string): Promise<ResolvedAccount> {
  let igUserId: string | undefined;
  let username: string | undefined;
  if (isInstagramLoginToken(token)) {
    const me = await getMe(token);
    if (!me.ok) {
      return { ok: false, reason: "rejected", message: me.error.message };
    }
    igUserId = me.data.user_id ?? me.data.id;
    username = me.data.username;
  } else {
    const assigned = await listAssignedAccounts(token);
    if (!assigned.ok) {
      return { ok: false, reason: "rejected", message: assigned.error.message };
    }
    const accounts = assigned.data.data ?? [];
    if (accounts.length > 1) {
      return {
        ok: false,
        reason: "failed",
        message: `this token covers ${accounts.length} instagram accounts. generate one that covers only the account you want to connect.`,
      };
    }
    igUserId = accounts[0]?.id;
    username = accounts[0]?.username;
  }
  if (!igUserId || !username) {
    return {
      ok: false,
      reason: "failed",
      message: "instagram returned no account id or username",
    };
  }
  return { ok: true, igUserId, username };
}

async function readExpiry(token: string): Promise<Date | null> {
  if (isInstagramLoginToken(token)) {
    return new Date(Date.now() + LONG_LIVED_DAYS * DAY_MS);
  }
  const app = await getTokenApp(token);
  if (!app.ok || !app.data.id) return null;
  const info = await inspectToken(token, app.data.id, getEnv().META_APP_SECRET);
  const expiresAt = info.ok ? info.data.data?.expires_at : undefined;
  return expiresAt ? new Date(expiresAt * 1000) : null;
}

export async function connectAccount(
  token: string,
  confirmReplace: boolean,
): Promise<ConnectResult> {
  const existing = await getAccount();
  if (existing && !confirmReplace)
    return { ok: false, reason: "needs_confirm" };

  const resolved = await resolveAccount(token);
  if (!resolved.ok) return resolved;
  const { igUserId, username } = resolved;

  const [sub, tokenExpiresAt] = await Promise.all([
    subscribeApp(token, igUserId),
    readExpiry(token),
  ]);
  const values = {
    igUserId,
    username,
    accessTokenEnc: encryptToken(token, getEnv().TOKEN_ENCRYPTION_KEY),
    tokenExpiresAt,
    lastRefreshAt: isInstagramLoginToken(token) ? new Date() : null,
    lastRefreshError: null,
  };
  if (existing) {
    await db.update(igAccount).set(values).where(eq(igAccount.id, existing.id));
  } else {
    await db.insert(igAccount).values(values);
  }

  return {
    ok: true,
    username,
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
    const sub = await subscribeApp(token, account.igUserId);
    return sub.ok ? { ok: true } : { ok: false, message: sub.error.message };
  } catch {
    return { ok: false, message: "couldn't read the stored token" };
  }
}
