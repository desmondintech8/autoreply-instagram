import { createAlert, DAY_MS, HOUR_MS } from "@/lib/alerts/rows";
import { safeEqual } from "@/lib/crypto/safe-equal";
import { getAccount } from "@/lib/db/queries/account";
import {
  activeRulesSince,
  failStuckProcessing,
  purgeLoginAttempts,
  purgeWebhookLog,
} from "@/lib/db/queries/cron";
import { getEnv } from "@/lib/env";
import { refreshAccountToken } from "@/lib/meta/token-refresh";

export const runtime = "nodejs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";

const ALERT_WINDOW_MS = 23 * HOUR_MS;
const STUCK_AFTER_MS = 10 * 60 * 1000;
const RETENTION_MS = 30 * DAY_MS;
const EXPIRY_WARN_MS = 7 * DAY_MS;
const SILENCE_MS = 3 * DAY_MS;

type Summary = Record<string, number | string>;

async function step(
  name: string,
  summary: Summary,
  fn: () => Promise<Summary>,
) {
  try {
    Object.assign(summary, await fn());
  } catch {
    summary[`${name}_error`] = 1;
  }
}

export async function GET(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${getEnv().CRON_SECRET}`;
  if (!safeEqual(header, expected)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const summary: Summary = {};
  const now = Date.now();
  let expiresAt: Date | null = null;
  let refreshFailed = false;

  await step("token_refresh", summary, async () => {
    const account = await getAccount();
    if (!account) return { token_refresh: "no_account" };
    const result = await refreshAccountToken(account);
    expiresAt = result.expiresAt;
    refreshFailed = result.outcome === "failed";
    return { token_refresh: result.outcome };
  });

  await step("token_alerts", summary, async () => {
    let created = 0;
    if (refreshFailed) {
      const ok = await createAlert(
        "token_refresh_failed",
        "Instagram token refresh failed. Reconnect the account in Settings.",
        ALERT_WINDOW_MS,
      );
      if (ok) created++;
    }
    const exp = expiresAt as Date | null;
    if (exp && exp.getTime() - now <= EXPIRY_WARN_MS) {
      const ok = await createAlert(
        "token_expiring",
        "Instagram token expires within 7 days.",
        ALERT_WINDOW_MS,
      );
      if (ok) created++;
    }
    return { token_alerts_created: created };
  });

  await step("stuck", summary, async () => {
    const failed = await failStuckProcessing(new Date(now - STUCK_AFTER_MS));
    if (failed > 0) {
      await createAlert(
        "dm_failure",
        `${failed} comment event(s) were interrupted and marked failed.`,
        HOUR_MS,
      );
    }
    return { stuck_failed: failed };
  });

  await step("webhook_silence", summary, async () => {
    const account = await getAccount();
    const rules = await activeRulesSince();
    if (!account || rules.count === 0) return { webhook_alert_created: 0 };
    const reference = account.webhookLastSeenAt ?? rules.oldest;
    if (!reference || now - reference.getTime() < SILENCE_MS) {
      return { webhook_alert_created: 0 };
    }
    const ok = await createAlert(
      "no_webhook",
      "No webhook received in 3 days while rules are active. Check the webhook setup.",
      ALERT_WINDOW_MS,
    );
    return { webhook_alert_created: ok ? 1 : 0 };
  });

  await step("purge_webhook_log", summary, async () => ({
    webhook_log_purged: await purgeWebhookLog(new Date(now - RETENTION_MS)),
  }));

  await step("purge_login_attempts", summary, async () => ({
    login_attempts_purged: await purgeLoginAttempts(
      new Date(now - RETENTION_MS),
    ),
  }));

  return Response.json(summary);
}
