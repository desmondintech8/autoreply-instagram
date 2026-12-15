import { Tray } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { AlertPreview } from "@/components/stats/alert-preview";
import { HomeCharts } from "@/components/stats/home-charts";
import { NewPostsCard } from "@/components/stats/new-posts-card";
import { SetupChecklist } from "@/components/stats/setup-checklist";
import { StatsGrid } from "@/components/stats/stats-grid";
import { WindowSwitch } from "@/components/stats/window-switch";
import { Button } from "@/components/ui/button";
import { listUnread } from "@/lib/alerts/rows";
import { requireOwner } from "@/lib/auth/guard";
import { getAccount } from "@/lib/db/queries/account";
import { setupProgress } from "@/lib/db/queries/events";
import { listLiveRuleMediaIds } from "@/lib/db/queries/rules";
import { getOverallStats, parseWindow } from "@/lib/db/queries/stats";
import { listNewPostsWithoutRule } from "@/lib/meta/media";

// See planning/02-design.md#scr-03-home (CP-01)

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string | string[] }>;
}) {
  await requireOwner();
  const days = parseWindow((await searchParams).days);
  const account = await getAccount();

  if (!account) {
    return (
      <>
        <PageHeader title="home" />
        <SetupChecklist
          state={{
            connected: false,
            webhookSeen: false,
            hasRule: false,
            commented: false,
            delivered: false,
          }}
        />
      </>
    );
  }

  const [stats, newPosts, unread, ruleIds, progress] = await Promise.all([
    getOverallStats(days),
    listNewPostsWithoutRule(),
    listUnread(3),
    listLiveRuleMediaIds(),
    setupProgress(),
  ]);

  return (
    <>
      <PageHeader title="home" actions={<WindowSwitch days={days} />} />
      <SetupChecklist
        state={{
          connected: true,
          webhookSeen: account.webhookLastSeenAt !== null,
          hasRule: ruleIds.size > 0,
          ...progress,
        }}
      />
      {ruleIds.size === 0 ? (
        <EmptyState
          icon={Tray}
          title="no rules yet"
          action={
            <Button asChild>
              <Link href="/posts">go to posts →</Link>
            </Button>
          }
        >
          no rules yet. pick a reel and give it a keyword.
        </EmptyState>
      ) : (
        <>
          <StatsGrid stats={stats} />
          {stats.matched > 0 ? <HomeCharts stats={stats} /> : null}
          {stats.matched === 0 ? (
            <p className="text-caption text-text-muted">
              quiet {days === 7 ? "week" : "month"}. no matched comments in the
              last {days} days.
            </p>
          ) : null}
        </>
      )}
      <NewPostsCard posts={newPosts.slice(0, 5)} />
      <AlertPreview alerts={unread} />
    </>
  );
}
