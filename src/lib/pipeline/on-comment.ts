import { createAlert, HOUR_MS } from "@/lib/alerts/rows";
import { decryptToken } from "@/lib/crypto/token-cipher";
import { getAccount } from "@/lib/db/queries/account";
import {
  getActiveRuleForSend,
  insertEvent,
  setOutcome,
} from "@/lib/db/queries/events";
import { getLiveRuleByMedia } from "@/lib/db/queries/rules";
import { getEnv } from "@/lib/env";
import { type MessageButton, sendPrivateReply } from "@/lib/meta/client";
import {
  type CommentChangeValue,
  commentChangeValueSchema,
  type WebhookEvent,
} from "@/lib/meta/payloads";
import { matchComment } from "@/lib/rules/matcher";
import { isExpired, isRateLimited, raiseRateLimitAlert } from "./limits";
import { generateLinkCode } from "./link-code";
import { postPublicReply } from "./public-reply";

// See planning/01-prd.md#f-005-comment-matching-and-scoping-mvp and planning/decisions.md#D-026

export const GATE_PAYLOAD_PREFIX = "gate:";
const GATE_BUTTON_TITLE = "I followed ✅";
const DEFAULT_LINK_BUTTON_TITLE = "Get the link";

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

  const rule = await getLiveRuleByMedia(mediaId);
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
  return () =>
    deliver({
      eventId,
      ruleId: rule.id,
      commentId,
      linkCode,
      accessTokenEnc: account.accessTokenEnc,
      igUserId: account.igUserId,
    });
}

async function deliver(args: {
  eventId: number;
  ruleId: number;
  commentId: string;
  linkCode: string;
  accessTokenEnc: string;
  igUserId: string;
}): Promise<void> {
  try {
    if (await isRateLimited()) {
      await setOutcome(args.eventId, "skipped_rate_limit");
      await raiseRateLimitAlert();
      return;
    }

    const rule = await getActiveRuleForSend(args.ruleId);
    if (!rule) {
      await setOutcome(args.eventId, "failed", {
        failureReason: "rule_missing",
      });
      return;
    }

    const env = getEnv();
    const token = decryptToken(args.accessTokenEnc, env.TOKEN_ENCRYPTION_KEY);

    const gated = rule.followRequired;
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
      });
      await createAlert(
        "dm_failure",
        "A private reply failed to send. Check the post's event log for the Meta error.",
        HOUR_MS,
      );
      return;
    }

    await setOutcome(args.eventId, gated ? "gate_pending" : "sent", {
      dmSentAt: new Date(),
    });

    if (rule.publicReplyEnabled) {
      await postPublicReply({
        token,
        eventId: args.eventId,
        ruleId: args.ruleId,
        commentId: args.commentId,
        variants: rule.publicReplies,
        lastIdx: rule.lastPublicReplyIdx,
      });
    }
  } catch {
    await setOutcome(args.eventId, "failed", {
      failureReason: "internal_error",
    }).catch(() => undefined);
  }
}
