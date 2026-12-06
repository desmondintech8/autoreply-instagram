import { CaretRight } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { RuleStatusBadge } from "@/components/ui/badge";
import { captionStart, formatPostDate, mediaTypeLabel } from "./format";
import { PostThumbnail } from "./post-thumbnail";

// See planning/02-design.md#scr-04-posts-list

export type PostRowData = {
  mediaId: string;
  caption: string | null;
  mediaType: string | null;
  thumbnailUrl: string | null;
  postedAt: Date | null;
  ruleStatus: "active" | "paused" | "none";
};

export function PostList({ rows }: { rows: PostRowData[] }) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-surface">
      {rows.map((row) => {
        const start = captionStart(row.caption);
        const label = row.ruleStatus === "none" ? "add rule" : "edit rule";
        return (
          <li key={row.mediaId}>
            <Link
              href={`/posts/${encodeURIComponent(row.mediaId)}/edit`}
              aria-label={`${label}: ${start}`}
              className="flex min-h-18 items-center gap-3 px-4 py-3 hover:bg-surface-muted active:bg-border"
            >
              <PostThumbnail
                url={row.thumbnailUrl}
                alt=""
                mediaType={row.mediaType}
              />
              <span className="grid min-w-0 flex-1 gap-1">
                <span className="line-clamp-2 text-body text-text">
                  {start}
                </span>
                <span className="text-caption text-text-muted">
                  {mediaTypeLabel(row.mediaType)}
                  {row.postedAt ? (
                    <>
                      {" · "}
                      <time dateTime={row.postedAt.toISOString()}>
                        {formatPostDate(row.postedAt)}
                      </time>
                    </>
                  ) : null}
                </span>
              </span>
              <RuleStatusBadge status={row.ruleStatus} />
              <CaretRight
                size={16}
                aria-hidden
                className="shrink-0 text-text-muted"
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
