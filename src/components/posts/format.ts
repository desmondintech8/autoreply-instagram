import { getEnv } from "@/lib/env";

// See planning/02-design.md#7-accessibility (A11Y-12)

export function formatPostDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: getEnv().OWNER_TIMEZONE,
  }).format(date);
}

export function mediaTypeLabel(mediaType: string | null): string {
  if (mediaType === "REELS" || mediaType === "VIDEO") return "reel";
  if (mediaType === "IMAGE") return "photo";
  if (mediaType === "CAROUSEL_ALBUM") return "carousel";
  return "post";
}

export function captionStart(caption: string | null, max = 120): string {
  const text = (caption ?? "").replace(/\s+/g, " ").trim();
  if (text === "") return "no caption";
  return text.length > max ? `${text.slice(0, max)}...` : text;
}
