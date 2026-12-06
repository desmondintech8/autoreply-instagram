import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const autoreply = pgSchema("autoreply");

export const matchMode = autoreply.enum("match_mode", [
  "contains",
  "whole_word",
  "exact",
  "regex",
]);

export const eventOutcome = autoreply.enum("event_outcome", [
  "processing",
  "sent",
  "gate_pending",
  "unlocked",
  "gate_exhausted",
  "failed",
  "skipped_duplicate",
  "skipped_rate_limit",
  "skipped_expired",
]);

const tz = (name: string) => timestamp(name, { withTimezone: true });
const id = () =>
  bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity();

export const igAccount = autoreply.table("ig_account", {
  id: id(),
  igUserId: text("ig_user_id").notNull(),
  username: text("username").notNull(),
  accessTokenEnc: text("access_token_enc").notNull(),
  tokenExpiresAt: tz("token_expires_at"),
  lastRefreshAt: tz("last_refresh_at"),
  lastRefreshError: text("last_refresh_error"),
  webhookLastSeenAt: tz("webhook_last_seen_at"),
});

export const rules = autoreply.table(
  "rules",
  {
    id: id(),
    mediaId: text("media_id"),
    attachPhrase: text("attach_phrase"),
    mediaCaption: text("media_caption"),
    mediaPermalink: text("media_permalink"),
    mediaThumbnailUrl: text("media_thumbnail_url"),
    mediaType: text("media_type"),
    keywords: text("keywords").array().notNull().default(sql`'{}'::text[]`),
    matchMode: matchMode("match_mode").notNull().default("contains"),
    regex: text("regex"),
    dmText: text("dm_text").notNull(),
    buttonLabel: text("button_label"),
    resourceUrl: text("resource_url"),
    followRequired: boolean("follow_required").notNull().default(false),
    gateText: text("gate_text"),
    publicReplyEnabled: boolean("public_reply_enabled")
      .notNull()
      .default(false),
    publicReplies: text("public_replies")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    lastPublicReplyIdx: integer("last_public_reply_idx"),
    active: boolean("active").notNull().default(true),
    createdAt: tz("created_at").notNull().defaultNow(),
    updatedAt: tz("updated_at").notNull().defaultNow(),
    deletedAt: tz("deleted_at"),
  },
  (t) => [
    uniqueIndex("rules_media_id_live_uq")
      .on(t.mediaId)
      .where(sql`${t.deletedAt} is null`),
  ],
);

export const events = autoreply.table(
  "events",
  {
    id: id(),
    ruleId: bigint("rule_id", { mode: "number" })
      .notNull()
      .references(() => rules.id),
    mediaId: text("media_id").notNull(),
    commentId: text("comment_id").notNull(),
    commenterIgsid: text("commenter_igsid").notNull(),
    commenterUsername: text("commenter_username"),
    commentText: text("comment_text"),
    commentedAt: tz("commented_at").notNull(),
    outcome: eventOutcome("outcome").notNull().default("processing"),
    failureReason: text("failure_reason"),
    metaError: text("meta_error"),
    dmSentAt: tz("dm_sent_at"),
    gateChecks: integer("gate_checks").notNull().default(0),
    unlockedAt: tz("unlocked_at"),
    linkCode: text("link_code"),
    publicReplyStatus: text("public_reply_status"),
    lastPostbackMid: text("last_postback_mid"),
    createdAt: tz("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("events_comment_id_uq").on(t.commentId),
    uniqueIndex("events_link_code_uq").on(t.linkCode),
    uniqueIndex("events_rule_commenter_dedup_uq")
      .on(t.ruleId, t.commenterIgsid)
      .where(
        sql`${t.outcome} in ('processing','sent','gate_pending','unlocked','gate_exhausted')`,
      ),
    index("events_media_commented_idx").on(t.mediaId, t.commentedAt),
    index("events_rule_outcome_idx").on(t.ruleId, t.outcome),
    index("events_dm_sent_at_idx").on(t.dmSentAt),
    index("events_outcome_created_idx").on(t.outcome, t.createdAt),
  ],
);

export const clicks = autoreply.table(
  "clicks",
  {
    id: id(),
    eventId: bigint("event_id", { mode: "number" })
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    clickedAt: tz("clicked_at").notNull().defaultNow(),
  },
  (t) => [index("clicks_event_idx").on(t.eventId, t.clickedAt)],
);

export const webhookLog = autoreply.table(
  "webhook_log",
  {
    id: id(),
    receivedAt: tz("received_at").notNull().defaultNow(),
    field: text("field"),
    payload: jsonb("payload").notNull(),
  },
  (t) => [index("webhook_log_received_idx").on(t.receivedAt)],
);

export const alerts = autoreply.table(
  "alerts",
  {
    id: id(),
    type: text("type").notNull(),
    message: text("message").notNull(),
    createdAt: tz("created_at").notNull().defaultNow(),
    readAt: tz("read_at"),
    pushedAt: tz("pushed_at"),
  },
  (t) => [index("alerts_type_created_idx").on(t.type, t.createdAt)],
);

export const pushSubscriptions = autoreply.table(
  "push_subscriptions",
  {
    id: id(),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: tz("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("push_subscriptions_endpoint_uq").on(t.endpoint)],
);

export const loginAttempts = autoreply.table(
  "login_attempts",
  {
    id: id(),
    attemptedAt: tz("attempted_at").notNull().defaultNow(),
    ipHash: text("ip_hash").notNull(),
    success: boolean("success").notNull(),
  },
  (t) => [index("login_attempts_ip_time_idx").on(t.ipHash, t.attemptedAt)],
);
