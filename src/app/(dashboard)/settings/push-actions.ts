"use server";

import { z } from "zod";
import {
  deleteSubscription,
  hasSubscription,
  pushConfigured,
  saveSubscription,
  sendPush,
} from "@/lib/alerts/push";
import { requireOwner } from "@/lib/auth/guard";

// See planning/01-prd.md#f-012-alerts-and-pwa-push-v1 (F-012.2)

const subscriptionSchema = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(2000),
  keys: z.object({
    p256dh: z.string().min(1).max(500),
    auth: z.string().min(1).max(500),
  }),
});

export async function savePushSubscriptionAction(
  input: unknown,
): Promise<{ ok: boolean }> {
  await requireOwner();
  if (!pushConfigured()) return { ok: false };
  const parsed = subscriptionSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  await saveSubscription({
    endpoint: parsed.data.endpoint,
    p256dh: parsed.data.keys.p256dh,
    auth: parsed.data.keys.auth,
  });
  return { ok: true };
}

export async function removePushSubscriptionAction(
  endpoint: string,
): Promise<void> {
  await requireOwner();
  if (typeof endpoint !== "string" || endpoint.length > 2000) return;
  await deleteSubscription(endpoint);
}

export async function isSubscribedAction(endpoint: string): Promise<boolean> {
  await requireOwner();
  if (typeof endpoint !== "string" || endpoint.length > 2000) return false;
  return hasSubscription(endpoint);
}

export async function sendTestPushAction(): Promise<{ sent: number }> {
  await requireOwner();
  const sent = await sendPush({
    title: "autoreply",
    body: "test alert. push is working on this device.",
    url: "/alerts",
  });
  return { sent };
}
