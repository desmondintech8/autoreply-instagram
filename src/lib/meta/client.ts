import { accountPath, graphUrl } from "./version";

export type MetaError = {
  code: number | null;
  subcode: number | null;
  message: string;
  status: number;
};

export type MetaResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: MetaError };

export type MessageButton =
  | { type: "web_url"; title: string; url: string }
  | { type: "postback"; title: string; payload: string };

export type OutgoingMessage = { text: string; buttons?: MessageButton[] };

export type MeResult = { user_id?: string; id?: string; username: string };
export type AssignedAccount = { id: string; username?: string };
export type MediaItem = {
  id: string;
  caption?: string;
  media_type?: string;
  permalink?: string;
  thumbnail_url?: string;
  timestamp?: string;
};
export type SendResult = { recipient_id?: string; message_id?: string };
export type UserProfile = {
  id?: string;
  username?: string;
  name?: string;
  is_user_follow_business?: boolean;
  is_business_follow_user?: boolean;
};
export type RefreshResult = { access_token: string; expires_in: number };

export const WEBHOOK_FIELDS = "comments,messages,messaging_postbacks";

type RequestOptions = {
  method?: "GET" | "POST";
  query?: Record<string, string>;
  body?: unknown;
  token: string;
  tokenInQuery?: boolean;
  timeoutMs?: number;
};

async function call<T>(
  path: string,
  opts: RequestOptions,
): Promise<MetaResult<T>> {
  const url = new URL(graphUrl(path, opts.token));
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    url.searchParams.set(k, v);
  }
  const headers: Record<string, string> = {};
  if (opts.tokenInQuery) url.searchParams.set("access_token", opts.token);
  else headers.Authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(url, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      cache: "no-store",
      signal: opts.timeoutMs ? AbortSignal.timeout(opts.timeoutMs) : undefined,
    });
  } catch {
    return {
      ok: false,
      error: { code: null, subcode: null, message: "Network error", status: 0 },
    };
  }

  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (!res.ok) {
    const err = (json as { error?: Record<string, unknown> } | null)?.error;
    return {
      ok: false,
      error: {
        code: typeof err?.code === "number" ? err.code : null,
        subcode:
          typeof err?.error_subcode === "number" ? err.error_subcode : null,
        message:
          typeof err?.message === "string" ? err.message : `HTTP ${res.status}`,
        status: res.status,
      },
    };
  }
  return { ok: true, data: json as T };
}

function buildMessage(message: OutgoingMessage): Record<string, unknown> {
  if (!message.buttons?.length) return { text: message.text };
  return {
    attachment: {
      type: "template",
      payload: {
        template_type: "button",
        text: message.text,
        buttons: message.buttons,
      },
    },
  };
}

export function getMe(token: string) {
  return call<MeResult>("me", {
    token,
    query: { fields: "user_id,username" },
  });
}

export function listAssignedAccounts(token: string) {
  return call<{ data?: AssignedAccount[] }>("me/assigned_instagram_accounts", {
    token,
    query: { fields: "id,username" },
  });
}

export function getTokenApp(token: string) {
  return call<{ id?: string }>("app", { token, query: { fields: "id" } });
}

export function inspectToken(token: string, appId: string, appSecret: string) {
  return call<{ data?: { expires_at?: number } }>("debug_token", {
    token: `${appId}|${appSecret}`,
    query: { input_token: token },
  });
}

export function listMedia(token: string, igUserId: string, limit = 25) {
  return call<{ data: MediaItem[] }>(accountPath(token, igUserId, "media"), {
    token,
    query: {
      fields: "id,caption,media_type,permalink,thumbnail_url,timestamp",
      limit: String(limit),
    },
  });
}

export function subscribeApp(
  token: string,
  igUserId: string,
  fields = WEBHOOK_FIELDS,
) {
  return call<{ success: boolean }>(
    accountPath(token, igUserId, "subscribed_apps"),
    { token, method: "POST", query: { subscribed_fields: fields } },
  );
}

export function sendPrivateReply(
  token: string,
  igUserId: string,
  commentId: string,
  message: OutgoingMessage,
) {
  return call<SendResult>(`${igUserId}/messages`, {
    token,
    method: "POST",
    body: {
      recipient: { comment_id: commentId },
      message: buildMessage(message),
    },
  });
}

export function sendMessage(
  token: string,
  igUserId: string,
  recipientIgsid: string,
  message: OutgoingMessage,
) {
  return call<SendResult>(`${igUserId}/messages`, {
    token,
    method: "POST",
    body: { recipient: { id: recipientIgsid }, message: buildMessage(message) },
  });
}

export function replyToComment(token: string, commentId: string, text: string) {
  return call<{ id: string }>(`${commentId}/replies`, {
    token,
    method: "POST",
    body: { message: text },
  });
}

export function getUserProfile(
  token: string,
  igsid: string,
  timeoutMs?: number,
) {
  return call<UserProfile>(igsid, {
    token,
    timeoutMs,
    query: {
      fields: "name,username,is_user_follow_business,is_business_follow_user",
    },
  });
}

export function refreshLongLivedToken(token: string) {
  return call<RefreshResult>("refresh_access_token", {
    token,
    tokenInQuery: true,
    query: { grant_type: "ig_refresh_token" },
  });
}
