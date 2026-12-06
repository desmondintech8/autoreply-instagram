import { CaretRight, PencilSimple } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { RuleStatusBadge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  EMPTY_STATS,
  formatClickRate,
  getStatsByPost,
} from "@/lib/db/queries/stats";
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

export async function PostList({ rows }: { rows: PostRowData[] }) {
  const stats = await getStatsByPost(7);
  return (
    <>
      <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-surface md:hidden">
        {rows.map((row) => {
          const start = captionStart(row.caption);
          const encoded = encodeURIComponent(row.mediaId);
          const rowStats = stats.get(row.mediaId);
          const matched = rowStats?.matched ?? 0;
          const delivered = rowStats?.delivered ?? 0;
          const rate = rowStats ? formatClickRate(rowStats) : "n/a";
          const editLabel =
            row.ruleStatus === "none" ? "add rule" : "edit rule";
          const mainHref =
            row.ruleStatus === "none" && matched === 0
              ? `/posts/${encoded}/edit`
              : `/posts/${encoded}`;
          return (
            <li
              key={row.mediaId}
              className="flex items-center hover:bg-surface-muted"
            >
              <Link
                href={mainHref}
                aria-label={`view events: ${start}`}
                className="flex min-h-18 min-w-0 flex-1 items-center gap-3 px-4 py-3 active:bg-border"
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
                  <span className="text-caption text-text-muted tabular-nums">
                    {matched} matched, {delivered} delivered, {rate} clicks (7
                    days)
                  </span>
                </span>
                <RuleStatusBadge status={row.ruleStatus} />
                <CaretRight
                  size={16}
                  aria-hidden
                  className="shrink-0 text-text-muted"
                />
              </Link>
              <Link
                href={`/posts/${encoded}/edit`}
                aria-label={`${editLabel}: ${start}`}
                className="mr-2 grid size-10 shrink-0 place-items-center rounded-md text-text hover:bg-border"
              >
                <PencilSimple size={18} aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
      <Table containerClassName="hidden md:block">
        <TableCaption>posts with stats for the last 7 days</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>post</TableHead>
            <TableHead>rule</TableHead>
            <TableHead>matched</TableHead>
            <TableHead>delivered</TableHead>
            <TableHead className="hidden lg:table-cell">gate pending</TableHead>
            <TableHead className="hidden lg:table-cell">
              gate exhausted
            </TableHead>
            <TableHead className="hidden lg:table-cell">failed</TableHead>
            <TableHead className="hidden lg:table-cell">skipped</TableHead>
            <TableHead className="hidden lg:table-cell">
              unique clicks
            </TableHead>
            <TableHead>click rate</TableHead>
            <TableHead>
              <span className="sr-only">actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const start = captionStart(row.caption);
            const encoded = encodeURIComponent(row.mediaId);
            const st = stats.get(row.mediaId) ?? EMPTY_STATS;
            const href =
              row.ruleStatus === "none" && st.matched === 0
                ? `/posts/${encoded}/edit`
                : `/posts/${encoded}`;
            return (
              <TableRow key={row.mediaId}>
                <TableCell className="max-w-72">
                  <Link
                    href={href}
                    aria-label={`view events: ${start}`}
                    className="flex items-center gap-3"
                  >
                    <PostThumbnail
                      url={row.thumbnailUrl}
                      alt=""
                      mediaType={row.mediaType}
                    />
                    <span className="grid min-w-0 gap-0.5">
                      <span className="line-clamp-1 text-body text-text">
                        {start}
                      </span>
                      <span className="text-caption text-text-muted">
                        {mediaTypeLabel(row.mediaType)}
                        {row.postedAt
                          ? ` · ${formatPostDate(row.postedAt)}`
                          : ""}
                      </span>
                    </span>
                  </Link>
                </TableCell>
                <TableCell>
                  <RuleStatusBadge status={row.ruleStatus} />
                </TableCell>
                <TableCell>{st.matched}</TableCell>
                <TableCell>{st.delivered}</TableCell>
                <TableCell className="hidden lg:table-cell">
                  {st.gatePending}
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  {st.gateExhausted}
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  {st.failed}
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  {st.skipped}
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  {st.uniqueClicks}
                </TableCell>
                <TableCell>{formatClickRate(st)}</TableCell>
                <TableCell>
                  <Link
                    href={`/posts/${encoded}/edit`}
                    aria-label={`${row.ruleStatus === "none" ? "add rule" : "edit rule"}: ${start}`}
                    className="grid size-10 place-items-center rounded-md text-text hover:bg-border"
                  >
                    <PencilSimple size={18} aria-hidden />
                  </Link>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </>
  );
}
