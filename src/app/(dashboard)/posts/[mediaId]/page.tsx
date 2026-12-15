import { FilmReel, PencilSimple } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { DailyLineChart } from "@/components/charts/daily-line-chart";
import { EventList } from "@/components/events/event-list";
import {
  OutcomeFilterChips,
  outcomeHref,
} from "@/components/events/outcome-filter";
import { ExportButton } from "@/components/posts/export-button";
import { captionStart } from "@/components/posts/format";
import { PostThumbnail } from "@/components/posts/post-thumbnail";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { LifetimeRow } from "@/components/stats/lifetime-row";
import { RuleStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { requireOwner } from "@/lib/auth/guard";
import { getAccount } from "@/lib/db/queries/account";
import {
  countOutcomeFilters,
  getLatestRuleSnapshot,
  listPostEvents,
  parseOutcomeFilter,
  parsePage,
} from "@/lib/db/queries/post-events";
import {
  dailySeries,
  getLifetimeStats,
  parseWindow,
} from "@/lib/db/queries/stats";
import { getEnv } from "@/lib/env";
import { getMediaCaption } from "@/lib/meta/media";

// See planning/02-design.md#scr-06-post-detail-event-list

export default async function PostDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ mediaId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireOwner();
  const { mediaId } = await params;
  const query = await searchParams;
  const days = parseWindow(query.days);
  const filter = parseOutcomeFilter(query.outcome);
  const page = parsePage(query.page);
  const basePath = `/posts/${encodeURIComponent(mediaId)}`;
  const timezone = getEnv().OWNER_TIMEZONE;

  const [rule, stats, series, result, counts] = await Promise.all([
    getLatestRuleSnapshot(mediaId),
    getLifetimeStats(mediaId),
    dailySeries(mediaId),
    listPostEvents(mediaId, filter, page),
    countOutcomeFilters(mediaId),
  ]);

  const media = rule
    ? null
    : await getAccount().then((account) =>
        account ? getMediaCaption(mediaId, account.accessTokenEnc) : null,
      );

  const status = !rule
    ? "none"
    : rule.deleted
      ? "deleted"
      : rule.active
        ? "active"
        : "paused";

  return (
    <>
      <PageHeader
        title="post"
        actions={
          <div className="flex flex-wrap justify-end gap-2">
            <ExportButton mediaId={mediaId} />
            <Button asChild variant="ghost">
              <Link href="/posts">back to posts</Link>
            </Button>
          </div>
        }
      />
      <section className="flex items-start gap-3">
        <PostThumbnail
          url={rule?.mediaThumbnailUrl ?? media?.thumbnailUrl ?? null}
          alt=""
          mediaType={rule?.mediaType ?? media?.mediaType ?? null}
        />
        <div className="grid min-w-0 flex-1 gap-2">
          <p className="line-clamp-2 text-body text-text">
            {captionStart(rule?.mediaCaption ?? media?.caption ?? null)}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <RuleStatusBadge status={status} />
            {rule && rule.keywords.length > 0 ? (
              <span className="text-caption text-text-muted">
                keywords: {rule.keywords.join(", ")}
              </span>
            ) : null}
            {(rule?.mediaPermalink ?? media?.permalink) ? (
              <a
                href={rule?.mediaPermalink ?? media?.permalink ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="text-caption text-text underline"
              >
                open on instagram
              </a>
            ) : null}
          </div>
          {status !== "deleted" ? (
            <div>
              <Button asChild variant="secondary" size="sm">
                <Link href={`${basePath}/edit`}>
                  <PencilSimple size={16} aria-hidden />
                  {rule ? "edit rule" : "add rule"}
                </Link>
              </Button>
            </div>
          ) : (
            <p className="text-caption text-text-muted">
              this rule was deleted. past events are kept below.
            </p>
          )}
        </div>
      </section>
      <LifetimeRow stats={stats} />
      {series.length > 0 ? (
        <Card className="grid gap-3">
          <CardTitle>daily activity</CardTitle>
          <DailyLineChart points={series} />
        </Card>
      ) : (
        <p className="text-caption text-text-muted">
          no daily data yet. the chart appears after the first matched comment.
        </p>
      )}
      <OutcomeFilterChips
        basePath={basePath}
        active={filter}
        days={days}
        counts={counts}
      />
      {result.events.length === 0 ? (
        filter === "all" ? (
          <EmptyState icon={FilmReel} title="no events yet">
            no comments have matched this post yet.
          </EmptyState>
        ) : (
          <EmptyState
            icon={FilmReel}
            title="nothing here"
            action={
              <Button asChild variant="ghost">
                <Link href={outcomeHref(basePath, "all", days)}>show all</Link>
              </Button>
            }
          >
            no events with this outcome.
          </EmptyState>
        )
      ) : (
        <>
          <EventList items={result.events} timezone={timezone} />
          <p className="text-caption text-text-muted">
            times shown relative, hover for exact time in {timezone}
          </p>
          <nav aria-label="pagination" className="flex items-center gap-2">
            {page > 1 ? (
              <Button asChild variant="secondary" size="sm">
                <Link href={outcomeHref(basePath, filter, days, page - 1)}>
                  newer
                </Link>
              </Button>
            ) : null}
            {result.hasNext ? (
              <Button asChild variant="secondary" size="sm">
                <Link href={outcomeHref(basePath, filter, days, page + 1)}>
                  older
                </Link>
              </Button>
            ) : null}
          </nav>
        </>
      )}
    </>
  );
}
