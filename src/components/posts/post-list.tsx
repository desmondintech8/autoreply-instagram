import {
  CaretDown,
  CaretRight,
  PencilSimple,
  Plus,
} from "@phosphor-icons/react/ssr";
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
  clickRate,
  EMPTY_STATS,
  formatClickRate,
  getStatsByPost,
  type Stats,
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

export const POST_SORTS = [
  "newest",
  "matched",
  "delivered",
  "clicks",
  "rate",
] as const;

export type PostSort = (typeof POST_SORTS)[number];

const SORT_LABEL: Record<PostSort, string> = {
  newest: "newest",
  matched: "matched",
  delivered: "delivered",
  clicks: "clicks",
  rate: "click rate",
};

export function parsePostSort(value: string | string[] | undefined): PostSort {
  return POST_SORTS.find((item) => item === value) ?? "newest";
}

function sortValue(sort: PostSort, st: Stats): number {
  if (sort === "matched") return st.matched;
  if (sort === "delivered") return st.delivered;
  if (sort === "clicks") return st.uniqueClicks;
  return clickRate(st) ?? -1;
}

function sortRows(
  rows: PostRowData[],
  sort: PostSort,
  stats: Map<string, Stats>,
): PostRowData[] {
  if (sort === "newest") return rows;
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      const diff =
        sortValue(sort, stats.get(b.row.mediaId) ?? EMPTY_STATS) -
        sortValue(sort, stats.get(a.row.mediaId) ?? EMPTY_STATS);
      return diff !== 0 ? diff : a.index - b.index;
    })
    .map((item) => item.row);
}

function SortHead({
  sort,
  current,
  numeric = true,
  className,
}: {
  sort: PostSort;
  current: PostSort;
  numeric?: boolean;
  className?: string;
}) {
  const active = sort === current;
  return (
    <TableHead
      data-numeric={numeric || undefined}
      aria-sort={active ? "descending" : undefined}
      className={className}
    >
      <Link
        href={sort === "newest" ? "/posts" : `/posts?sort=${sort}`}
        scroll={false}
        className={
          active
            ? "inline-flex items-center gap-1 font-bold text-text"
            : "inline-flex items-center gap-1 hover:text-text"
        }
      >
        {sort === "newest" ? "post" : SORT_LABEL[sort].replace("click ", "")}
        {active ? <CaretDown size={12} aria-hidden /> : null}
      </Link>
    </TableHead>
  );
}

function MobileSort({ current }: { current: PostSort }) {
  return (
    <nav
      aria-label="sort posts"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-text-muted md:hidden"
    >
      <span>sort:</span>
      {POST_SORTS.map((sort) => (
        <Link
          key={sort}
          href={sort === "newest" ? "/posts" : `/posts?sort=${sort}`}
          scroll={false}
          aria-current={sort === current ? "true" : undefined}
          className={
            sort === current
              ? "font-bold text-text underline underline-offset-4"
              : "hover:text-text"
          }
        >
          {SORT_LABEL[sort]}
        </Link>
      ))}
    </nav>
  );
}

function RuleCell({
  mediaId,
  status,
  caption,
}: {
  mediaId: string;
  status: PostRowData["ruleStatus"];
  caption: string;
}) {
  if (status !== "none") return <RuleStatusBadge status={status} />;
  return (
    <Button asChild variant="ghost" size="sm" className="shrink-0">
      <Link
        href={`/posts/${encodeURIComponent(mediaId)}/edit`}
        aria-label={`add rule: ${caption}`}
      >
        <Plus size={16} aria-hidden />
        add rule
      </Link>
    </Button>
  );
}

function EditRuleLink({
  mediaId,
  caption,
}: {
  mediaId: string;
  caption: string;
}) {
  return (
    <Link
      href={`/posts/${encodeURIComponent(mediaId)}/edit`}
      aria-label={`edit rule: ${caption}`}
      className="grid size-10 shrink-0 place-items-center rounded-md text-text hover:bg-border"
    >
      <PencilSimple size={18} aria-hidden />
    </Link>
  );
}

export async function PostList({
  rows: unsorted,
  sort = "newest",
}: {
  rows: PostRowData[];
  sort?: PostSort;
}) {
  const stats = await getStatsByPost(7);
  const rows = sortRows(unsorted, sort, stats);
  return (
    <>
      <MobileSort current={sort} />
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
                {row.ruleStatus === "none" ? null : (
                  <RuleStatusBadge status={row.ruleStatus} />
                )}
                <CaretRight
                  size={16}
                  aria-hidden
                  className="shrink-0 text-text-muted"
                />
              </Link>
              <span className="mr-2">
                {row.ruleStatus === "none" ? (
                  <RuleCell
                    mediaId={row.mediaId}
                    status={row.ruleStatus}
                    caption={start}
                  />
                ) : (
                  <EditRuleLink mediaId={row.mediaId} caption={start} />
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <Table containerClassName="hidden md:block">
        <TableCaption>posts with stats for the last 7 days</TableCaption>
        <TableHeader>
          <TableRow>
            <SortHead
              sort="newest"
              current={sort}
              numeric={false}
              className="px-3"
            />
            <TableHead className="px-2">rule</TableHead>
            <SortHead sort="matched" current={sort} className="px-2" />
            <SortHead sort="delivered" current={sort} className="px-2" />
            <TableHead data-numeric className="hidden px-2 2xl:table-cell">
              pending
            </TableHead>
            <TableHead data-numeric className="hidden px-2 2xl:table-cell">
              exhausted
            </TableHead>
            <TableHead data-numeric className="hidden px-2 xl:table-cell">
              failed
            </TableHead>
            <TableHead data-numeric className="hidden px-2 2xl:table-cell">
              skipped
            </TableHead>
            <SortHead
              sort="clicks"
              current={sort}
              className="hidden px-2 xl:table-cell"
            />
            <SortHead sort="rate" current={sort} className="px-2" />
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
                <TableCell className="w-full min-w-56 max-w-0 px-3 py-2">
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
                      <span
                        title={start}
                        className="line-clamp-2 text-body text-text"
                      >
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
                  <RuleCell
                    mediaId={row.mediaId}
                    status={row.ruleStatus}
                    caption={start}
                  />
                </TableCell>
                <TableCell data-numeric className="px-2">
                  {st.matched}
                </TableCell>
                <TableCell data-numeric className="px-2">
                  {st.delivered}
                </TableCell>
                <TableCell data-numeric className="hidden px-2 2xl:table-cell">
                  {st.gatePending}
                </TableCell>
                <TableCell data-numeric className="hidden px-2 2xl:table-cell">
                  {st.gateExhausted}
                </TableCell>
                <TableCell data-numeric className="hidden px-2 xl:table-cell">
                  {st.failed}
                </TableCell>
                <TableCell data-numeric className="hidden px-2 2xl:table-cell">
                  {st.skipped}
                </TableCell>
                <TableCell data-numeric className="hidden px-2 xl:table-cell">
                  {st.uniqueClicks}
                </TableCell>
                <TableCell data-numeric className="px-2">
                  {formatClickRate(st)}
                </TableCell>
                <TableCell className="px-2 text-right">
                  {row.ruleStatus === "none" ? null : (
                    <EditRuleLink mediaId={row.mediaId} caption={start} />
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </>
  );
}
