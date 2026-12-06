import { endSession } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";

// See planning/01-prd.md#7 (CL-014)

export async function POST(request: Request) {
  const { APP_URL } = getEnv();
  if (request.headers.get("origin") !== APP_URL) {
    return new Response(null, { status: 403 });
  }
  await endSession();
  return Response.redirect(`${APP_URL}/sign-in`, 303);
}
