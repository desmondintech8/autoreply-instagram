"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/guard";
import { retryEvent } from "@/lib/pipeline/on-comment";

// See planning/01-prd.md#f-019

export type RetryState = { ok: boolean; message: string };

const OUTCOME_MESSAGE: Record<string, string> = {
  sent: "sent this time",
  gate_pending: "sent, waiting on their follow",
  failed: "still failing. check the reason",
  skipped_rate_limit: "hit the hourly limit again, try later",
};

export async function retryEventAction(eventId: number): Promise<RetryState> {
  await requireOwner();
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return { ok: false, message: "couldn't find that event" };
  }
  const result = await retryEvent(eventId);
  revalidatePath("/", "layout");
  if (!result.ok) {
    if (result.reason === "already_delivered") {
      return { ok: false, message: "they already got a DM for this rule" };
    }
    if (result.reason === "no_account") {
      return { ok: false, message: "connect instagram first" };
    }
    return { ok: false, message: "can't retry this one anymore" };
  }
  return {
    ok: result.outcome === "sent" || result.outcome === "gate_pending",
    message: OUTCOME_MESSAGE[result.outcome] ?? "done",
  };
}
