import { cache } from "react";
import { decryptToken } from "@/lib/crypto/token-cipher";
import { getAccount } from "@/lib/db/queries/account";
import { listLiveRuleMediaIds } from "@/lib/db/queries/rules";
import { getEnv } from "@/lib/env";
import { accountPath, graphUrl } from "./version";

// See planning/01-prd.md#f-004-reel-rules-mvp

const MEDIA_FIELDS =
  "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp";
const NEW_POST_WINDOW_DAYS = 14;

export type MediaPost = {
  id: string;
  caption: string | null;
  mediaType: string | null;
  thumbnailUrl: string | null;
  permalink: string | null;
  timestamp: Date | null;
};

export type MediaListResult =
  | { status: "not_connected" }
  | { status: "error"; message: string }
  | { status: "ok"; posts: MediaPost[] };

type RawMedia = {
  id?: string;
  caption?: string;
  media_type?: string;
  media_product_type?: string;
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
  timestamp?: string;
};

function toPost(raw: RawMedia): MediaPost | null {
  if (!raw.id) return null;
  const time = raw.timestamp ? new Date(raw.timestamp) : null;
  return {
    id: raw.id,
    caption: raw.caption ?? null,
    mediaType:
      raw.media_product_type === "REELS"
        ? "REELS"
        : (raw.media_type ?? raw.media_product_type ?? null),
    thumbnailUrl:
      raw.thumbnail_url ??
      (raw.media_type === "IMAGE" || raw.media_type === "CAROUSEL_ALBUM"
        ? (raw.media_url ?? null)
        : null),
    permalink: raw.permalink ?? null,
    timestamp: time && !Number.isNaN(time.getTime()) ? time : null,
  };
}

async function fetchLatestMedia(): Promise<MediaListResult> {
  const account = await getAccount();
  if (!account) return { status: "not_connected" };

  let token: string;
  try {
    token = decryptToken(account.accessTokenEnc, getEnv().TOKEN_ENCRYPTION_KEY);
  } catch {
    return { status: "error", message: "couldn't read the stored token" };
  }

  const url = new URL(
    graphUrl(accountPath(token, account.igUserId, "media"), token),
  );
  url.searchParams.set("fields", MEDIA_FIELDS);
  url.searchParams.set("limit", "25");
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      data?: RawMedia[];
      error?: { message?: unknown };
    } | null;
    if (!res.ok) {
      const message =
        typeof json?.error?.message === "string"
          ? json.error.message
          : `HTTP ${res.status}`;
      return { status: "error", message };
    }
    const posts = (json?.data ?? [])
      .map(toPost)
      .filter((post): post is MediaPost => post !== null);
    return { status: "ok", posts };
  } catch {
    return { status: "error", message: "network error" };
  }
}

export const getLatestMedia = cache(fetchLatestMedia);

export function filterNewWithoutRule(
  posts: readonly MediaPost[],
  liveRuleMediaIds: ReadonlySet<string>,
  now: Date = new Date(),
  windowDays: number = NEW_POST_WINDOW_DAYS,
): MediaPost[] {
  const cutoff = now.getTime() - windowDays * 86_400_000;
  return posts
    .slice(0, 25)
    .filter(
      (post) =>
        post.timestamp !== null &&
        post.timestamp.getTime() >= cutoff &&
        !liveRuleMediaIds.has(post.id),
    );
}

export async function listNewPostsWithoutRule(): Promise<MediaPost[]> {
  const media = await getLatestMedia();
  if (media.status !== "ok") return [];
  return filterNewWithoutRule(media.posts, await listLiveRuleMediaIds());
}

export const MEDIA_CAPTION_TIMEOUT_MS = 3000;

export async function getMediaCaption(
  mediaId: string,
  accessTokenEnc: string,
): Promise<MediaPost | null> {
  try {
    const token = decryptToken(accessTokenEnc, getEnv().TOKEN_ENCRYPTION_KEY);
    const res = await fetch(
      graphUrl(encodeURIComponent(mediaId), token) + `?fields=${MEDIA_FIELDS}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal: AbortSignal.timeout(MEDIA_CAPTION_TIMEOUT_MS),
      },
    );
    if (!res.ok) return null;
    return toPost((await res.json()) as RawMedia);
  } catch {
    return null;
  }
}
