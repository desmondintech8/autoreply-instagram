import { eq, inArray } from "drizzle-orm";
import * as webpush from "web-push";
import { alerts, db, pushSubscriptions } from "@/lib/db";
import { getEnv } from "@/lib/env";

// See planning/01-prd.md#f-012-alerts-and-pwa-push-v1 and planning/03-tech-stack.md

export type PushPayload = { title: string; body: string; url?: string };

export function pushConfigured(): boolean {
  const env = getEnv();
  return Boolean(
    env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && env.VAPID_SUBJECT,
  );
}

export async function saveSubscription(sub: {
  endpoint: string;
  p256dh: string;
  auth: string;
}): Promise<void> {
  await db
    .insert(pushSubscriptions)
    .values(sub)
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { p256dh: sub.p256dh, auth: sub.auth },
    });
}

export async function deleteSubscription(endpoint: string): Promise<void> {
  await db
    .delete(pushSubscriptions)
    .where(eq(pushSubscriptions.endpoint, endpoint));
}

export async function hasSubscription(endpoint: string): Promise<boolean> {
  const [row] = await db
    .select({ id: pushSubscriptions.id })
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.endpoint, endpoint))
    .limit(1);
  return Boolean(row);
}

export async function sendPush(payload: PushPayload): Promise<number> {
  if (!pushConfigured()) return 0;
  const env = getEnv();
  webpush.setVapidDetails(
    env.VAPID_SUBJECT as string,
    env.VAPID_PUBLIC_KEY as string,
    env.VAPID_PRIVATE_KEY as string,
  );
  const subs = await db.select().from(pushSubscriptions);
  const gone: number[] = [];
  let sent = 0;
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          JSON.stringify(payload),
          { TTL: 60 * 60 * 24 },
        );
        sent++;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) gone.push(sub.id);
      }
    }),
  );
  if (gone.length > 0) {
    await db
      .delete(pushSubscriptions)
      .where(inArray(pushSubscriptions.id, gone));
  }
  return sent;
}

const TITLES: Record<string, string> = {
  token_expiring: "instagram token expiring",
  token_refresh_failed: "token refresh failed",
  no_webhook: "no webhooks lately",
  dm_failure: "a DM failed",
  follow_status_unavailable: "follow check unavailable",
  rate_limit: "hourly DM limit hit",
  post_spike: "a post is taking off",
};

export async function pushAlert(
  id: number,
  type: string,
  message: string,
): Promise<void> {
  try {
    const sent = await sendPush({
      title: TITLES[type] ?? "autoreply",
      body: message,
      url: "/alerts",
    });
    if (sent > 0) {
      await db
        .update(alerts)
        .set({ pushedAt: new Date() })
        .where(eq(alerts.id, id));
    }
  } catch {}
}
