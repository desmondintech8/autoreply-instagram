export const GRAPH_API_VERSION = "v26.0";

// See planning/decisions.md#D-046

const INSTAGRAM_LOGIN_BASE_URL = "https://graph.instagram.com";
const UNIFIED_LOGIN_BASE_URL = "https://graph.facebook.com";

export function isInstagramLoginToken(token: string): boolean {
  return token.startsWith("IG");
}

export function metaBaseUrl(token: string): string {
  const override = process.env.META_API_BASE_URL?.trim();
  const fallback = isInstagramLoginToken(token)
    ? INSTAGRAM_LOGIN_BASE_URL
    : UNIFIED_LOGIN_BASE_URL;
  return (override || fallback).replace(/\/+$/, "");
}

export function graphUrl(path: string, token: string): string {
  return `${metaBaseUrl(token)}/${GRAPH_API_VERSION}/${path.replace(/^\/+/, "")}`;
}

export function accountPath(
  token: string,
  igUserId: string,
  edge: string,
): string {
  return `${isInstagramLoginToken(token) ? "me" : igUserId}/${edge}`;
}
