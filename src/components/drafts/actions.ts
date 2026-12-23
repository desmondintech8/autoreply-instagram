"use server";

import { revalidatePath } from "next/cache";
import {
  limitErrors,
  type RuleFormValues,
  toRuleInput,
} from "@/components/rules/form-values";
import { requireOwner } from "@/lib/auth/guard";
import { describeFailure } from "@/lib/db/failure";
import {
  createDraftRule,
  deleteDraft,
  updateDraft,
} from "@/lib/db/queries/rules";
import { validateRule } from "@/lib/rules/validate";
import { attachPhraseError, resolveAttachPhrase } from "./attach-phrase";

// See planning/01-prd.md#f-022 and planning/decisions.md#D-045

export type DeleteDraftResult = { ok: true } | { ok: false; message: string };

export type SaveDraftResult =
  | { ok: true; id: number }
  | { ok: false; errors: Record<string, string> };

export async function deleteDraftAction(
  id: number,
): Promise<DeleteDraftResult> {
  await requireOwner();
  try {
    if (!(await deleteDraft(id))) {
      return { ok: false, message: "this draft no longer exists." };
    }
  } catch (error) {
    return { ok: false, message: describeFailure("delete draft", error) };
  }
  revalidatePath("/posts");
  return { ok: true };
}

export async function saveDraftAction(
  id: number | null,
  input: RuleFormValues,
  attachPhrase: string,
): Promise<SaveDraftResult> {
  await requireOwner();
  const checked = validateRule(toRuleInput(input));
  const errors: Record<string, string> = {
    ...(checked.ok ? {} : checked.errors),
    ...limitErrors(input),
  };
  const phraseError = attachPhraseError(attachPhrase, input.matchMode);
  if (phraseError) errors.attachPhrase = phraseError;
  if (!checked.ok || Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  const phrase = resolveAttachPhrase(attachPhrase, checked.value.keywords);

  let savedId: number;
  try {
    if (id === null) {
      const created = await createDraftRule(toRuleInput(input), phrase);
      if (!created.ok) return { ok: false, errors: created.errors };
      savedId = created.id;
    } else {
      if (!(await updateDraft(id, checked.value, phrase))) {
        return {
          ok: false,
          errors: {
            form: "this draft is gone. it was deleted or already attached to a post.",
          },
        };
      }
      savedId = id;
    }
  } catch (error) {
    return {
      ok: false,
      errors: { form: describeFailure("save draft", error) },
    };
  }
  revalidatePath("/posts");
  return { ok: true, id: savedId };
}
