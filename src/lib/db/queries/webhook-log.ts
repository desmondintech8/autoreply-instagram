import { desc } from "drizzle-orm";
import { db, webhookLog } from "@/lib/db";

export type WebhookLogInsert = {
  field: string | null;
  payload: Record<string, unknown>;
};

export async function insertWebhookLogs(rows: WebhookLogInsert[]) {
  if (rows.length === 0) return;
  await db.insert(webhookLog).values(rows);
}

export async function latestWebhookLogs(limit = 20) {
  return db
    .select()
    .from(webhookLog)
    .orderBy(desc(webhookLog.receivedAt))
    .limit(limit);
}
