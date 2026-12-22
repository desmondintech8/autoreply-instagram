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
  createRule,
  getLiveRuleByMedia,
  setRuleActive,
  softDeleteRule,
  updateRule,
} from "@/lib/db/queries/rules";
import { getLatestMedia } from "@/lib/meta/media";
import { validateRule } from "@/lib/rules/validate";

// See planning/01-prd.md#f-004-reel-rules-mvp

export type SaveRuleResult =
  | { ok: true }
  | { ok: false; errors: Record<string, string>; conflict?: boolean };

export type SimpleResult = { ok: true } | { ok: false; message: string };

function refresh(mediaId: string) {
  revalidatePath("/posts");
  revalidatePath(`/posts/${mediaId}/edit`);
}

export async function saveRuleAction(
  mediaId: string,
  mode: "create" | "update",
  input: RuleFormValues,
): Promise<SaveRuleResult> {
  await requireOwner();
  const checked = validateRule(toRuleInput(input));
  const extra = limitErrors(input);
  if (!checked.ok || Object.keys(extra).length > 0) {
    return {
      ok: false,
      errors: { ...(checked.ok ? {} : checked.errors), ...extra },
    };
  }
  const values: RuleFormValues = {
    ...checked.value,
    publicReplyVariants: checked.value.publicReplyVariants,
  };

  try {
    const existing = await getLiveRuleByMedia(mediaId);
    if (mode === "create") {
      if (existing) {
        return {
          ok: false,
          conflict: true,
          errors: {
            form: "this post already has a rule. edit that one instead",
          },
        };
      }
      const media = await getLatestMedia();
      const post =
        media.status === "ok"
          ? media.posts.find((item) => item.id === mediaId)
          : undefined;
      if (!post) {
        return {
          ok: false,
          errors: {
            form: "couldn't find this post on instagram. refresh the posts list and try again.",
          },
        };
      }
      const created = await createRule(
        {
          mediaId,
          mediaCaption: post.caption,
          mediaPermalink: post.permalink,
          mediaThumbnailUrl: post.thumbnailUrl,
          mediaType: post.mediaType,
        },
        values,
      );
      if (!created.ok) {
        return {
          ok: false,
          conflict: true,
          errors: {
            form: "this post already has a rule. edit that one instead",
          },
        };
      }
    } else {
      if (!existing || !(await updateRule(existing.id, values))) {
        return {
          ok: false,
          errors: { form: "this rule no longer exists. go back to posts." },
        };
      }
    }
  } catch (error) {
    return { ok: false, errors: { form: describeFailure("save rule", error) } };
  }
  refresh(mediaId);
  return { ok: true };
}

export async function setRuleActiveAction(
  mediaId: string,
  active: boolean,
): Promise<SimpleResult> {
  await requireOwner();
  try {
    const existing = await getLiveRuleByMedia(mediaId);
    if (!existing || !(await setRuleActive(existing.id, active))) {
      return { ok: false, message: "this rule no longer exists." };
    }
  } catch (error) {
    return { ok: false, message: describeFailure("pause rule", error) };
  }
  refresh(mediaId);
  return { ok: true };
}

export async function deleteRuleAction(mediaId: string): Promise<SimpleResult> {
  await requireOwner();
  try {
    const existing = await getLiveRuleByMedia(mediaId);
    if (!existing || !(await softDeleteRule(existing.id))) {
      return { ok: false, message: "this rule no longer exists." };
    }
  } catch (error) {
    return { ok: false, message: describeFailure("delete rule", error) };
  }
  refresh(mediaId);
  return { ok: true };
}
