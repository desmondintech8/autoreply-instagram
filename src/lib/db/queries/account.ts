import { eq } from "drizzle-orm";
import { db, igAccount } from "@/lib/db";

export async function getAccount() {
  const [row] = await db.select().from(igAccount).limit(1);
  return row ?? null;
}

export async function touchWebhookSeen() {
  const account = await getAccount();
  if (!account) return;
  await db
    .update(igAccount)
    .set({ webhookLastSeenAt: new Date() })
    .where(eq(igAccount.id, account.id));
}
