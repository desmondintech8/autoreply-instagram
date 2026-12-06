import { type NextRequest, NextResponse } from "next/server";
import { sessionCookieName, verifySession } from "@/lib/auth/session";

// See planning/03-tech-stack.md#3-repo-structure and planning/01-prd.md (F-001.3)

export async function proxy(request: NextRequest) {
  let valid = false;
  try {
    valid = await verifySession(
      request.cookies.get(sessionCookieName())?.value,
    );
  } catch {
    valid = false;
  }
  if (valid) return NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/sign-in", request.url));
}

export const config = {
  matcher: [
    "/((?!api/webhook|api/mcp|api/cron|r/|sign-in|sign-out|_next/|icons/|manifest\\.webmanifest|sw\\.js|favicon\\.ico).*)",
  ],
};
