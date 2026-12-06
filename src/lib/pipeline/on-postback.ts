import { createAlert, DAY_MS } from "@/lib/alerts/rows";
import { decryptToken } from "@/lib/crypto/token-cipher";
import { getAccount } from "@/lib/db/queries/account";
import {
  claimUnlock,
  getGateEvent,
  markStatusUnavailable,
  recordFailedCheck,
  recordGateMetaError,
  revertUnlock,
} from "@/lib/db/queries/gate";
import { getEnv } from "@/lib/env";
import {
  getUserProfile,
  type MessageButton,
  type MetaError,
  sendMessage,
} from "@/lib/meta/client";
import { messagingItemSchema, type WebhookEvent } from "@/lib/meta/payloads";
import { GATE_PAYLOAD_PREFIX } from "./on-comment";

// See planning/01-prd.md#f-006-dm-delivery-and-follow-gate-mvp and CL-002 to CL-004

const GATE_BUTTON_TITLE = "I followed ✅";
const DEFAULT_LINK_BUTTON_TITLE = "Get the link";
const NOT_FOLLOWING_TEXT =
  "hmm, not seeing a follow yet. follow me, then tap the button again 👇";
const EXHAUSTED_TEXT = "no worries, no more checks for this one";
const UNAVAILABLE_TEXT = "having trouble checking, tap again in a bit";
const UNAVAILABLE_ALERT =
  "Follow status could not be read for a gate check. Commenters are asked to tap again; no links were sent.";

function formatMetaError(error: MetaError): string {
  return `${error.code ?? "n/a"}: ${error.message}`.slice(0, 500);
}

function parseEventId(payload: string | undefined): number | null {
  if (!payload?.startsWith(GATE_PAYLOAD_PREFIX)) return null;
  const raw = payload.slice(GATE_PAYLOAD_PREFIX.length);
  if (!/^\d{1,15}$/.test(raw)) return null;
  return Number(raw);
}

export async function handlePostback(event: WebhookEvent): Promise<void> {
  const item = messagingItemSchema.safeParse(event.payload);
  if (!item.success) return;
  const senderId = item.data.sender?.id;
  const eventId = parseEventId(item.data.postback?.payload);
  if (!senderId || eventId === null) return;

  const row = await getGateEvent(eventId);
  if (!row) return;
  if (row.outcome !== "gate_pending") return;
  if (row.commenterIgsid !== senderId) return;

  const account = await getAccount();
  if (!account) return;
  const env = getEnv();
  const token = decryptToken(account.accessTokenEnc, env.TOKEN_ENCRYPTION_KEY);

  const gateButton: MessageButton = {
    type: "postback",
    title: GATE_BUTTON_TITLE,
    payload: `${GATE_PAYLOAD_PREFIX}${eventId}`,
  };

  const profile = await getUserProfile(token, senderId);
  const following = profile.ok
    ? profile.data.is_user_follow_business
    : undefined;

  if (typeof following !== "boolean") {
    await markStatusUnavailable(eventId);
    await createAlert("follow_status_unavailable", UNAVAILABLE_ALERT, DAY_MS);
    const sent = await sendMessage(token, account.igUserId, senderId, {
      text: UNAVAILABLE_TEXT,
      buttons: [gateButton],
    });
    if (!sent.ok)
      await recordGateMetaError(eventId, formatMetaError(sent.error));
    return;
  }

  if (following) {
    if (!(await claimUnlock(eventId, row.gateChecks))) return;
    const sent = await sendMessage(token, account.igUserId, senderId, {
      text: row.dmText,
      buttons: [
        {
          type: "web_url",
          title: row.buttonLabel?.trim() || DEFAULT_LINK_BUTTON_TITLE,
          url: `${env.APP_URL}/r/${row.linkCode}`,
        },
      ],
    });
    if (!sent.ok) await revertUnlock(eventId, formatMetaError(sent.error));
    return;
  }

  const result = await recordFailedCheck(eventId, row.gateChecks);
  if (!result) return;
  const sent = await sendMessage(
    token,
    account.igUserId,
    senderId,
    result.exhausted
      ? { text: EXHAUSTED_TEXT }
      : { text: NOT_FOLLOWING_TEXT, buttons: [gateButton] },
  );
  if (!sent.ok) await recordGateMetaError(eventId, formatMetaError(sent.error));
}
