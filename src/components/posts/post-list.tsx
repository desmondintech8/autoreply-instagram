import { CaretRight, PencilSimple, Plus } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { RuleStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

function RuleAction({
  mediaId,
  status,
  caption,
}: {
  mediaId: string;
  status: PostRowData["ruleStatus"];
  caption: string;
}) {
  const href = `/posts/${encodeURIComponent(mediaId)}/edit`;
  if (status === "none") {
    return (
      <Button asChild variant="ghost" size="sm" className="shrink-0">
        <Link href={href} aria-label={`add rule: ${caption}`}>
          <Plus size={16} aria-hidden />
          add rule
        </Link>
      </Button>
    );
  }
  return (
    <Link
      href={href}
      aria-label={`edit rule: ${caption}`}
      className="grid size-10 shrink-0 place-items-center rounded-md text-text hover:bg-border"
    >
      <PencilSimple size={18} aria-hidden />
    </Link>
  );
}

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
              <span className="mr-2">
                <RuleAction
                  mediaId={row.mediaId}
                  status={row.ruleStatus}
                  caption={start}
                />
              </span>
            </li>
          );
        })}
      </ul>
      <Table containerClassName="hidden md:block">
        <TableCaption>posts with stats for the last 7 days</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead className="px-3">post</TableHead>
            <TableHead className="px-2">rule</TableHead>
            <TableHead data-numeric className="px-2">
              matched
            </TableHead>
            <TableHead data-numeric className="px-2">
              delivered
            </TableHead>
            <TableHead data-numeric className="hidden px-2 xl:table-cell">
              pending
            </TableHead>
            <TableHead data-numeric className="hidden px-2 xl:table-cell">
              exhausted
            </TableHead>
            <TableHead data-numeric className="hidden px-2 xl:table-cell">
              failed
            </TableHead>
            <TableHead data-numeric className="hidden px-2 xl:table-cell">
              skipped
            </TableHead>
            <TableHead data-numeric className="hidden px-2 xl:table-cell">
              clicks
            </TableHead>
            <TableHead data-numeric className="px-2">
              rate
            </TableHead>
            <TableHead className="px-2 text-right">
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
                <TableCell className="w-full min-w-40 max-w-0 px-3">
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
                <TableCell className="px-2">
                  <RuleStatusBadge status={row.ruleStatus} />
                </TableCell>
                <TableCell data-numeric className="px-2">
                  {st.matched}
                </TableCell>
                <TableCell data-numeric className="px-2">
                  {st.delivered}
                </TableCell>
                <TableCell data-numeric className="hidden px-2 xl:table-cell">
                  {st.gatePending}
                </TableCell>
                <TableCell data-numeric className="hidden px-2 xl:table-cell">
                  {st.gateExhausted}
                </TableCell>
                <TableCell data-numeric className="hidden px-2 xl:table-cell">
                  {st.failed}
                </TableCell>
                <TableCell data-numeric className="hidden px-2 xl:table-cell">
                  {st.skipped}
                </TableCell>
                <TableCell data-numeric className="hidden px-2 xl:table-cell">
                  {st.uniqueClicks}
                </TableCell>
                <TableCell data-numeric className="px-2">
                  {formatClickRate(st)}
                </TableCell>
                <TableCell className="px-2 text-right">
                  <RuleAction
                    mediaId={row.mediaId}
                    status={row.ruleStatus}
                    caption={start}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </>
  );
}
