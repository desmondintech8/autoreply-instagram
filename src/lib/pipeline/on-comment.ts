import { createAlert, HOUR_MS } from "@/lib/alerts/rows";
import { decryptToken } from "@/lib/crypto/token-cipher";
import { getAccount } from "@/lib/db/queries/account";
import {
  claimEventForRetry,
  getActiveRuleForSend,
  getEventOutcome,
  insertEvent,
  setOutcome,
  setPublicReplyStatus,
} from "@/lib/db/queries/events";
import {
  attachDraftToMedia,
  getLiveRuleByMedia,
  listDrafts,
  type RuleRecord,
} from "@/lib/db/queries/rules";
import { getEnv } from "@/lib/env";
import {
  getUserProfile,
  type MessageButton,
  sendPrivateReply,
} from "@/lib/meta/client";
import { getMediaCaption } from "@/lib/meta/media";
import {
  type CommentChangeValue,
  commentChangeValueSchema,
  type WebhookEvent,
} from "@/lib/meta/payloads";
import { pickDraftForPost } from "@/lib/rules/drafts";
import { matchComment } from "@/lib/rules/matcher";
import {
  COMMENT_MAX_AGE_MS,
  checkPostSpike,
  isExpired,
  raiseRateLimitAlert,
  reserveSendSlot,
} from "./limits";
import { generateLinkCode } from "./link-code";
import { postPublicReply } from "./public-reply";

// See planning/01-prd.md#f-005-comment-matching-and-scoping-mvp, planning/01-prd.md#f-022 and planning/decisions.md#D-026, D-038, D-047

export const GATE_PAYLOAD_PREFIX = "gate:";
const GATE_BUTTON_TITLE = "I followed ✅";
const DEFAULT_LINK_BUTTON_TITLE = "Get the link";
const FOLLOW_CHECK_TIMEOUT_MS = 3000;

export type CommentJob = () => Promise<void>;

function parseCommentedAt(value: CommentChangeValue): Date {
  const raw = (value as Record<string, unknown>).timestamp;
  if (typeof raw === "number") {
    return new Date(raw < 1e12 ? raw * 1000 : raw);
  }
  if (typeof raw === "string") {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

async function resolveRule(
  mediaId: string,
  accessTokenEnc: string,
): Promise<RuleRecord | null> {
  const live = await getLiveRuleByMedia(mediaId);
  if (live) return live;
  const drafts = await listDrafts({ activeOnly: true });
  if (drafts.length === 0) return null;
  const post = await getMediaCaption(mediaId, accessTokenEnc);
  if (!post) return null;
  const draft = pickDraftForPost(drafts, post.caption, post.timestamp);
  if (!draft) return null;
  const attached = await attachDraftToMedia(draft.id, {
    mediaId,
    mediaCaption: post.caption,
    mediaPermalink: post.permalink,
    mediaThumbnailUrl: post.thumbnailUrl,
    mediaType: post.mediaType,
  });
  if (!attached.ok && attached.reason === "draft_gone") {
    return resolveRule(mediaId, accessTokenEnc);
  }
  return getLiveRuleByMedia(mediaId);
}

export async function ingestComment(
  event: WebhookEvent,
): Promise<CommentJob | null> {
  const change = event.payload as { value?: unknown };
  const parsed = commentChangeValueSchema.safeParse(change.value);
  if (!parsed.success) return null;
  const value = parsed.data;
  const commentId = value.id;
  const mediaId = value.media?.id;
  const fromId = value.from?.id;
  const text = value.text;
  if (!commentId || !mediaId || !fromId || text === undefined) return null;

  const account = await getAccount();
  if (!account) return null;
  if (fromId === account.igUserId) return null;

  const rule = await resolveRule(mediaId, account.accessTokenEnc);
  if (!rule?.values.active) return null;
  const match = matchComment(
    { matchMode: rule.values.matchMode, keywords: rule.values.keywords },
    text,
  );
  if (!match.matched) return null;

  const commentedAt = parseCommentedAt(value);
  const base = {
    ruleId: rule.id,
    mediaId,
    commentId,
    commenterIgsid: fromId,
    commenterUsername: value.from?.username ?? null,
    commentText: text,
    commentedAt,
  };

  if (isExpired(commentedAt)) {
    await insertEvent({ ...base, outcome: "skipped_expired" });
    return null;
  }

  const linkCode = generateLinkCode();
  const inserted = await insertEvent({
    ...base,
    outcome: "processing",
    linkCode,
  });
  if (inserted.status === "already_handled") return null;
  if (inserted.status === "duplicate_commenter") {
    await insertEvent({ ...base, outcome: "skipped_duplicate" });
    return null;
  }

  const eventId = inserted.id;
  return async () => {
    await deliver({
      eventId,
      ruleId: rule.id,
      commentId,
      commenterIgsid: fromId,
      linkCode,
      accessTokenEnc: account.accessTokenEnc,
      igUserId: account.igUserId,
    });
    await checkPostSpike(
      mediaId,
      rule.values.matchMode === "regex" ? undefined : rule.values.keywords[0],
      rule.mediaCaption,
    ).catch(() => undefined);
  };
}

export type RetryResult =
  | { ok: true; outcome: string }
  | { ok: false; reason: "not_retriable" | "already_delivered" | "no_account" };

export async function retryEvent(eventId: number): Promise<RetryResult> {
  const account = await getAccount();
  if (!account) return { ok: false, reason: "no_account" };
  const claim = await claimEventForRetry(
    eventId,
    generateLinkCode(),
    COMMENT_MAX_AGE_MS,
  );
  if (claim.status !== "claimed") return { ok: false, reason: claim.status };
  await deliver({
    eventId,
    ruleId: claim.ruleId,
    commentId: claim.commentId,
    commenterIgsid: claim.commenterIgsid,
    linkCode: claim.linkCode,
    accessTokenEnc: account.accessTokenEnc,
    igUserId: account.igUserId,
  });
  const outcome = await getEventOutcome(eventId);
  return { ok: true, outcome: outcome ?? "failed" };
}

async function isKnownFollower(token: string, igsid: string) {
  const profile = await getUserProfile(token, igsid, FOLLOW_CHECK_TIMEOUT_MS);
  return profile.ok && profile.data.is_user_follow_business === true;
}

async function deliver(args: {
  eventId: number;
  ruleId: number;
  commentId: string;
  commenterIgsid: string;
  linkCode: string;
  accessTokenEnc: string;
  igUserId: string;
}): Promise<void> {
  let sentOutcome: "gate_pending" | "sent" | null = null;
  try {
    const rule = await getActiveRuleForSend(args.ruleId);
    if (!rule) {
      await setOutcome(args.eventId, "failed", {
        failureReason: "rule_inactive",
      });
      return;
    }

    if (!(await reserveSendSlot(args.eventId))) {
      await setOutcome(args.eventId, "skipped_rate_limit", { dmSentAt: null });
      await raiseRateLimitAlert();
      return;
    }

    const env = getEnv();
    const token = decryptToken(args.accessTokenEnc, env.TOKEN_ENCRYPTION_KEY);

    const gated =
      rule.followRequired &&
      !(await isKnownFollower(token, args.commenterIgsid));
    const buttons: MessageButton[] = gated
      ? [
          {
            type: "postback",
            title: GATE_BUTTON_TITLE,
            payload: `${GATE_PAYLOAD_PREFIX}${args.eventId}`,
          },
        ]
      : [
          {
            type: "web_url",
            title: rule.buttonLabel?.trim() || DEFAULT_LINK_BUTTON_TITLE,
            url: `${env.APP_URL}/r/${args.linkCode}`,
          },
        ];
    const text = gated ? (rule.gateText ?? rule.dmText) : rule.dmText;

    const result = await sendPrivateReply(
      token,
      args.igUserId,
      args.commentId,
      { text, buttons },
    );

    if (!result.ok) {
      const { code, message } = result.error;
      await setOutcome(args.eventId, "failed", {
        failureReason: "meta_error",
        metaError: `${code ?? "n/a"}: ${message}`.slice(0, 500),
        dmSentAt: null,
      });
      await createAlert(
        "dm_failure",
        "A private reply failed to send. Check the post's event log for the Meta error.",
        HOUR_MS,
      );
      return;
    }

    sentOutcome = gated ? "gate_pending" : "sent";
    await setOutcome(args.eventId, sentOutcome, {
      dmSentAt: new Date(),
    });

    if (rule.publicReplyEnabled) {
      try {
        await postPublicReply({
          token,
          eventId: args.eventId,
          ruleId: args.ruleId,
          commentId: args.commentId,
          variants: rule.publicReplies,
          lastIdx: rule.lastPublicReplyIdx,
        });
      } catch {
        await setPublicReplyStatus(
          args.eventId,
          "failed: internal_error",
        ).catch(() => undefined);
      }
    }
  } catch {
    if (sentOutcome) {
      await setOutcome(args.eventId, sentOutcome, {
        dmSentAt: new Date(),
      }).catch(() => undefined);
      return;
    }
    await setOutcome(args.eventId, "failed", {
      failureReason: "internal_error",
    }).catch(() => undefined);
  }
}
