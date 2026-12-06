import { NextResponse } from "next/server";
import {
  findLinkTarget,
  insertClick,
  LINK_CODE_PATTERN,
} from "@/lib/db/queries/clicks";
import { isLinkPreviewBot } from "@/lib/links/bots";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function renderNotFound(request: Request) {
  const page = await fetch(new URL("/r/not-found-page", request.url), {
    cache: "no-store",
  });
  return new Response(await page.text(), {
    status: 404,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  if (!LINK_CODE_PATTERN.test(code)) return renderNotFound(request);

  const target = await findLinkTarget(code);
  if (!target?.resourceUrl) return renderNotFound(request);

  if (!isLinkPreviewBot(request.headers.get("user-agent"))) {
    await insertClick(target.eventId);
  }

  return NextResponse.redirect(target.resourceUrl, 302);
}
