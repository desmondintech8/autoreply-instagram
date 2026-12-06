import { after } from "next/server";
import { safeEqual } from "@/lib/crypto/safe-equal";
import { getEnv } from "@/lib/env";
import { toEvents, webhookEnvelopeSchema } from "@/lib/meta/payloads";
import { verifySignature } from "@/lib/meta/signature";
import { ingestEvents } from "@/lib/pipeline/dispatch";

export const runtime = "nodejs";
export const maxDuration = 60;

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const mode = params.get("hub.mode");
  const token = params.get("hub.verify_token");
  const challenge = params.get("hub.challenge");
  if (
    mode === "subscribe" &&
    token &&
    challenge !== null &&
    safeEqual(token, getEnv().META_VERIFY_TOKEN)
  ) {
    return new Response(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: Request) {
  const raw = new Uint8Array(await request.arrayBuffer());
  const valid = verifySignature(
    raw,
    request.headers.get("x-hub-signature-256"),
    getEnv().META_APP_SECRET,
  );
  if (!valid) return new Response("Forbidden", { status: 403 });

  let parsed: ReturnType<typeof webhookEnvelopeSchema.safeParse>;
  try {
    parsed = webhookEnvelopeSchema.safeParse(
      JSON.parse(new TextDecoder().decode(raw)),
    );
  } catch {
    return new Response("Bad Request", { status: 400 });
  }
  if (!parsed.success) return new Response("Bad Request", { status: 400 });

  const events = toEvents(parsed.data);
  const { insertWebhookLogs } = await import("@/lib/db/queries/webhook-log");
  const { touchWebhookSeen } = await import("@/lib/db/queries/account");
  await insertWebhookLogs(
    events.map((e) => ({ field: e.field, payload: e.payload })),
  );
  await touchWebhookSeen();

  let run: () => Promise<void>;
  try {
    run = await ingestEvents(events);
  } catch {
    return new Response("Internal Server Error", { status: 500 });
  }
  after(run);
  return new Response("ok", { status: 200 });
}
