"use server";

import { isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { markRead } from "@/lib/alerts/rows";
import { requireOwner } from "@/lib/auth/guard";
import { alerts, db } from "@/lib/db";

// See planning/01-prd.md#f-012-push-alerts-v1 (F-012.4)

export async function markReadAction(formData: FormData): Promise<void> {
  await requireOwner();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  await markRead(id);
  revalidatePath("/", "layout");
}

export async function markAllReadAction(): Promise<void> {
  await requireOwner();
  await db
    .update(alerts)
    .set({ readAt: new Date() })
    .where(isNull(alerts.readAt));
  revalidatePath("/", "layout");
}
