"use server";

import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/guard";
import { deleteDraft } from "@/lib/db/queries/rules";

// See planning/01-prd.md#f-022

export type DeleteDraftResult = { ok: true } | { ok: false; message: string };

export async function deleteDraftAction(
  id: number,
): Promise<DeleteDraftResult> {
  await requireOwner();
  try {
    if (!(await deleteDraft(id))) {
      return { ok: false, message: "this draft no longer exists." };
    }
  } catch {
    return {
      ok: false,
      message: "something broke on our side. try again in a bit.",
    };
  }
  revalidatePath("/posts");
  return { ok: true };
}
