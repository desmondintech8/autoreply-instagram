ALTER TABLE "autoreply"."rules" ALTER COLUMN "media_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "autoreply"."rules" ADD COLUMN "attach_phrase" text;