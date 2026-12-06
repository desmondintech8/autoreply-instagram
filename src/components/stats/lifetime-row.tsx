import { formatClickRate, type Stats } from "@/lib/db/queries/stats";

// See planning/01-prd.md#f-009 (F-009.6)

export function LifetimeRow({ stats }: { stats: Stats }) {
  const items: Array<[string, string | number]> = [
    ["matched", stats.matched],
    ["delivered", stats.delivered],
    ["unique clicks", stats.uniqueClicks],
    ["click rate", formatClickRate(stats)],
    ["gate pending", stats.gatePending],
    ["gate exhausted", stats.gateExhausted],
    ["failed", stats.failed],
    ["skipped", stats.skipped],
  ];
  return (
    <section aria-label="lifetime totals" className="grid gap-2">
      <h2 className="text-label text-text-muted">lifetime totals</h2>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
        {items.map(([label, value]) => (
          <div key={label} className="flex flex-col">
            <dt className="text-caption text-text-muted">{label}</dt>
            <dd className="text-section-title text-text tabular-nums">
              {typeof value === "number"
                ? value.toLocaleString("en-US")
                : value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
