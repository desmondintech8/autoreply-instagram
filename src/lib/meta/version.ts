export const GRAPH_API_VERSION = "v26.0";

const DEFAULT_BASE_URL = "https://graph.instagram.com";

export function metaBaseUrl(): string {
  const override = process.env.META_API_BASE_URL?.trim();
  return (override || DEFAULT_BASE_URL).replace(/\/+$/, "");
}

export function graphUrl(path: string): string {
  return `${metaBaseUrl()}/${GRAPH_API_VERSION}/${path.replace(/^\/+/, "")}`;
}
