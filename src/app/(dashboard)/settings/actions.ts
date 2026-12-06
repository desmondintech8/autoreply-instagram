"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/auth/guard";
import {
  type ConnectResult,
  connectAccount,
  retrySubscribe,
} from "@/lib/meta/account";

// See planning/01-prd.md#f-002-connect-instagram-account-mvp

const tokenSchema = z.string().trim().min(10).max(1000);

export async function connectAction(
  token: string,
  confirmReplace: boolean,
): Promise<ConnectResult> {
  await requireOwner();
  const parsed = tokenSchema.safeParse(token);
  if (!parsed.success) {
    return {
      ok: false,
      reason: "failed",
      message: "paste your long-lived token",
    };
  }
  const result = await connectAccount(parsed.data, confirmReplace);
  if (result.ok) revalidatePath("/settings");
  return result;
}

export async function retrySubscribeAction() {
  await requireOwner();
  const result = await retrySubscribe();
  if (result.ok) revalidatePath("/settings");
  return result;
}
