import { DAY_MS } from "@/lib/alerts/rows";
import { decryptToken, encryptToken } from "@/lib/crypto/token-cipher";
import type { getAccount } from "@/lib/db/queries/account";
import { saveRefreshError, saveRefreshedToken } from "@/lib/db/queries/cron";
import { getEnv } from "@/lib/env";
import { refreshLongLivedToken } from "./client";
import { isInstagramLoginToken } from "./version";

// See planning/decisions.md#D-046

type Account = NonNullable<Awaited<ReturnType<typeof getAccount>>>;

export type RefreshOutcome = "refreshed" | "skipped" | "failed";

export async function refreshAccountToken(
  account: Account,
): Promise<{ outcome: RefreshOutcome; expiresAt: Date | null }> {
  const last = account.lastRefreshAt?.getTime() ?? 0;
  if (Date.now() - last < DAY_MS) {
    return { outcome: "skipped", expiresAt: account.tokenExpiresAt };
  }
  const key = getEnv().TOKEN_ENCRYPTION_KEY;
  try {
    const token = decryptToken(account.accessTokenEnc, key);
    if (!isInstagramLoginToken(token)) {
      return { outcome: "skipped", expiresAt: account.tokenExpiresAt };
    }
    const result = await refreshLongLivedToken(token);
    if (!result.ok) {
      await saveRefreshError(account.id, result.error.message);
      return { outcome: "failed", expiresAt: account.tokenExpiresAt };
    }
    const expiresAt = new Date(Date.now() + result.data.expires_in * 1000);
    await saveRefreshedToken(
      account.id,
      encryptToken(result.data.access_token, key),
      expiresAt,
    );
    return { outcome: "refreshed", expiresAt };
  } catch {
    await saveRefreshError(account.id, "refresh_exception");
    return { outcome: "failed", expiresAt: account.tokenExpiresAt };
  }
}
