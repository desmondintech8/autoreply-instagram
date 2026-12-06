import { and, desc, eq, gte, isNull } from "drizzle-orm";
import { alerts, db } from "@/lib/db";

export type AlertType =
  | "token_expiring"
  | "token_refresh_failed"
  | "no_webhook"
  | "dm_failure"
  | "follow_status_unavailable"
  | "rate_limit";

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;

export async function createAlert(
  type: AlertType,
  message: string,
  windowMs: number,
): Promise<boolean> {
  const since = new Date(Date.now() - windowMs);
  const [recent] = await db
    .select({ id: alerts.id })
    .from(alerts)
    .where(and(eq(alerts.type, type), gte(alerts.createdAt, since)))
    .limit(1);
  if (recent) return false;
  await db.insert(alerts).values({ type, message });
  return true;
}

export async function listUnread(limit = 50) {
  return db
    .select()
    .from(alerts)
    .where(isNull(alerts.readAt))
    .orderBy(desc(alerts.createdAt))
    .limit(limit);
}

export async function markRead(id: number) {
  await db
    .update(alerts)
    .set({ readAt: new Date() })
    .where(and(eq(alerts.id, id), isNull(alerts.readAt)));
}
