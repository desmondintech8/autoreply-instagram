"use client";

import { FilmReel, Image, Images } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-14)

function TypeIcon({ mediaType }: { mediaType: string | null }) {
  if (mediaType === "IMAGE") return <Image size={12} aria-hidden />;
  if (mediaType === "CAROUSEL_ALBUM") return <Images size={12} aria-hidden />;
  return <FilmReel size={12} aria-hidden />;
}

export function PostThumbnail({
  url,
  alt,
  mediaType,
  size = "sm",
}: {
  url: string | null;
  alt: string;
  mediaType: string | null;
  size?: "sm" | "lg";
}) {
  const [failed, setFailed] = useState(false);
  const showImage = url !== null && !failed;
  return (
    <span
      className={cn(
        "relative block shrink-0 overflow-hidden rounded-md border border-border bg-surface-muted",
        size === "sm" ? "size-12" : "aspect-[9/16] w-24",
      )}
    >
      {showImage ? (
        // biome-ignore lint/performance/noImgElement: remote Instagram CDN URLs, see planning/03-tech-stack.md
        <img
          src={url}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <span className="grid size-full place-items-center text-text-muted">
          <FilmReel size={size === "sm" ? 20 : 32} aria-hidden />
        </span>
      )}
      <span className="absolute right-1 bottom-1 grid size-5 place-items-center rounded-pill bg-nav/80 text-text-on-navy">
        <TypeIcon mediaType={mediaType} />
      </span>
    </span>
  );
}
