import Link from "next/link";
import type { OutcomeFilter } from "@/lib/db/queries/post-events";
import { cn } from "@/lib/utils";

// See planning/02-design.md#scr-06-post-detail-event-list (C-26)

const LABELS: Record<OutcomeFilter, string> = {
  all: "all",
  delivered: "delivered",
  gate_pending: "gate pending",
  gate_exhausted: "gate exhausted",
  failed: "failed",
  skipped: "skipped",
};

export function outcomeHref(
  basePath: string,
  filter: OutcomeFilter,
  days: number,
  page = 1,
): string {
  const params = new URLSearchParams();
  params.set("days", String(days));
  if (filter !== "all") params.set("outcome", filter);
  if (page > 1) params.set("page", String(page));
  return `${basePath}?${params.toString()}`;
}

export function OutcomeFilterChips({
  basePath,
  active,
  days,
  counts,
}: {
  basePath: string;
  active: OutcomeFilter;
  days: number;
  counts?: Partial<Record<OutcomeFilter, number>>;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="filter by outcome"
      className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"
    >
      {(Object.keys(LABELS) as OutcomeFilter[]).map((filter) => (
        <Link
          key={filter}
          href={outcomeHref(basePath, filter, days)}
          role="radio"
          aria-checked={filter === active}
          className={cn(
            "inline-flex h-8 shrink-0 gap-1.5 pointer-coarse:h-11 snap-start items-center rounded-pill border px-3 text-label",
            filter === active
              ? "border-transparent bg-surface-highlight text-text"
              : "border-border-strong bg-surface text-text-muted hover:bg-surface-muted",
          )}
        >
          {LABELS[filter]}
          {counts ? (
            <span className="tabular-nums text-text-muted">
              {counts[filter] ?? 0}
            </span>
          ) : null}
        </Link>
      ))}
    </div>
  );
}
