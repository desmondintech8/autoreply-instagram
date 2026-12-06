CREATE SCHEMA IF NOT EXISTS "autoreply";
--> statement-breakpoint
CREATE TYPE "autoreply"."event_outcome" AS ENUM('processing', 'sent', 'gate_pending', 'unlocked', 'gate_exhausted', 'failed', 'skipped_duplicate', 'skipped_rate_limit', 'skipped_expired');--> statement-breakpoint
CREATE TYPE "autoreply"."match_mode" AS ENUM('contains', 'exact', 'regex');--> statement-breakpoint
CREATE TABLE "autoreply"."alerts" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "autoreply"."alerts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"type" text NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_at" timestamp with time zone,
	"pushed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "autoreply"."clicks" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "autoreply"."clicks_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"event_id" bigint NOT NULL,
	"clicked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "autoreply"."events" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "autoreply"."events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"rule_id" bigint NOT NULL,
	"media_id" text NOT NULL,
	"comment_id" text NOT NULL,
	"commenter_igsid" text NOT NULL,
	"commenter_username" text,
	"comment_text" text,
	"commented_at" timestamp with time zone NOT NULL,
	"outcome" "autoreply"."event_outcome" DEFAULT 'processing' NOT NULL,
	"failure_reason" text,
	"meta_error" text,
	"dm_sent_at" timestamp with time zone,
	"gate_checks" integer DEFAULT 0 NOT NULL,
	"unlocked_at" timestamp with time zone,
	"link_code" text,
	"public_reply_status" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "autoreply"."ig_account" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "autoreply"."ig_account_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"ig_user_id" text NOT NULL,
	"username" text NOT NULL,
	"access_token_enc" text NOT NULL,
	"token_expires_at" timestamp with time zone,
	"last_refresh_at" timestamp with time zone,
	"last_refresh_error" text,
	"webhook_last_seen_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "autoreply"."login_attempts" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "autoreply"."login_attempts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"attempted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_hash" text NOT NULL,
	"success" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "autoreply"."push_subscriptions" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "autoreply"."push_subscriptions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"endpoint" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "autoreply"."rules" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "autoreply"."rules_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"media_id" text NOT NULL,
	"media_caption" text,
	"media_permalink" text,
	"media_thumbnail_url" text,
	"media_type" text,
	"keywords" text[] DEFAULT '{}'::text[] NOT NULL,
	"match_mode" "autoreply"."match_mode" DEFAULT 'contains' NOT NULL,
	"regex" text,
	"dm_text" text NOT NULL,
	"button_label" text,
	"resource_url" text,
	"follow_required" boolean DEFAULT false NOT NULL,
	"gate_text" text,
	"public_reply_enabled" boolean DEFAULT false NOT NULL,
	"public_replies" text[] DEFAULT '{}'::text[] NOT NULL,
	"last_public_reply_idx" integer,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "autoreply"."webhook_log" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "autoreply"."webhook_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"field" text,
	"payload" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "autoreply"."clicks" ADD CONSTRAINT "clicks_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "autoreply"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "autoreply"."events" ADD CONSTRAINT "events_rule_id_rules_id_fk" FOREIGN KEY ("rule_id") REFERENCES "autoreply"."rules"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "alerts_type_created_idx" ON "autoreply"."alerts" USING btree ("type","created_at");--> statement-breakpoint
CREATE INDEX "clicks_event_idx" ON "autoreply"."clicks" USING btree ("event_id","clicked_at");--> statement-breakpoint
CREATE UNIQUE INDEX "events_comment_id_uq" ON "autoreply"."events" USING btree ("comment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "events_link_code_uq" ON "autoreply"."events" USING btree ("link_code");--> statement-breakpoint
CREATE UNIQUE INDEX "events_rule_commenter_dedup_uq" ON "autoreply"."events" USING btree ("rule_id","commenter_igsid") WHERE "autoreply"."events"."outcome" in ('processing','sent','gate_pending','unlocked','gate_exhausted');--> statement-breakpoint
CREATE INDEX "events_media_commented_idx" ON "autoreply"."events" USING btree ("media_id","commented_at");--> statement-breakpoint
CREATE INDEX "events_rule_outcome_idx" ON "autoreply"."events" USING btree ("rule_id","outcome");--> statement-breakpoint
CREATE INDEX "events_dm_sent_at_idx" ON "autoreply"."events" USING btree ("dm_sent_at");--> statement-breakpoint
CREATE INDEX "events_outcome_created_idx" ON "autoreply"."events" USING btree ("outcome","created_at");--> statement-breakpoint
CREATE INDEX "login_attempts_ip_time_idx" ON "autoreply"."login_attempts" USING btree ("ip_hash","attempted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "push_subscriptions_endpoint_uq" ON "autoreply"."push_subscriptions" USING btree ("endpoint");--> statement-breakpoint
CREATE UNIQUE INDEX "rules_media_id_live_uq" ON "autoreply"."rules" USING btree ("media_id") WHERE "autoreply"."rules"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX "webhook_log_received_idx" ON "autoreply"."webhook_log" USING btree ("received_at");