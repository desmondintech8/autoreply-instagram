import { requireOwnerForRoute } from "@/lib/auth/guard";
import { listLeads } from "@/lib/db/queries/post-events";
import { toCsv } from "@/lib/export/csv";

// See planning/01-prd.md#f-009 (owner exports)

export const dynamic = "force-dynamic";

const HEADER = [
  "username",
  "profile_url",
  "comment",
  "commented_at",
  "post_id",
  "post_caption",
  "post_url",
  "outcome",
  "dm_sent_at",
  "clicked",
  "first_click_at",
];

const iso = (date: Date | null) => (date ? date.toISOString() : null);

export async function GET(request: Request): Promise<Response> {
  const denied = await requireOwnerForRoute();
  if (denied) return denied;

  const media = new URL(request.url).searchParams.get("media")?.trim();
  const leads = await listLeads(media || undefined);
  const csv = toCsv(
    HEADER,
    leads.map((lead) => [
      lead.username,
      lead.username ? `https://www.instagram.com/${lead.username}/` : null,
      lead.commentText,
      iso(lead.commentedAt),
      lead.mediaId,
      lead.caption?.replace(/\s+/g, " ").trim().slice(0, 120) ?? null,
      lead.permalink,
      lead.outcome,
      iso(lead.dmSentAt),
      lead.firstClickAt !== null,
      iso(lead.firstClickAt),
    ]),
  );
  const stamp = new Date().toISOString().slice(0, 10);
  const name = media ? `leads-${media}-${stamp}.csv` : `leads-${stamp}.csv`;
  return new Response(`﻿${csv}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${name.replace(/[^\w.-]/g, "_")}"`,
      "cache-control": "no-store",
    },
  });
}
