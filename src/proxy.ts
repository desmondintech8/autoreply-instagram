import { type NextRequest, NextResponse } from "next/server";
import { sessionCookieName, verifySession } from "@/lib/auth/session";

// See planning/03-tech-stack.md#3-repo-structure and planning/01-prd.md (F-001.3)

const PUBLIC_EXACT = new Set([
  "/sign-in",
  "/sign-out",
  "/privacy",
  "/api/webhook",
  "/api/mcp",
]);
const PUBLIC_PREFIXES = ["/api/cron/", "/api/mcp/", "/api/webhook/", "/r/"];

function isPublicPath(pathname: string) {
  return (
    PUBLIC_EXACT.has(pathname) ||
    PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  );
}

export async function proxy(request: NextRequest) {
  if (isPublicPath(request.nextUrl.pathname)) return NextResponse.next();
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
    "/((?!_next/|icons/|manifest\\.webmanifest$|sw\\.js$|favicon\\.ico$).*)",
  ],
};
