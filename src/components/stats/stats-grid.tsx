import { formatClickRate, type Stats } from "@/lib/db/queries/stats";
import { HighlightStat, StatTile } from "./stat-tile";

// See planning/02-design.md#scr-03-home

export function StatsGrid({ stats }: { stats: Stats }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <div className="col-span-2">
        <HighlightStat
          label="delivered"
          value={stats.delivered}
          sub="sent plus unlocked"
        />
      </div>
      <StatTile label="matched" value={stats.matched} />
      <StatTile label="gate pending" value={stats.gatePending} />
      <StatTile label="gate exhausted" value={stats.gateExhausted} />
      <StatTile label="failed" value={stats.failed} />
      <StatTile
        label="skipped"
        value={stats.skipped}
        sub={`${stats.skippedDuplicate} duplicate, ${stats.skippedRateLimit} rate limited, ${stats.skippedExpired} too old`}
      />
      <StatTile label="unique clicks" value={stats.uniqueClicks} />
      <StatTile label="click rate" value={formatClickRate(stats)} />
    </div>
  );
}
