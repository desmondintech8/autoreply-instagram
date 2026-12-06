import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

// See planning/02-design.md#62-component-table (C-12, C-13)

export function StatTile({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-1 p-4 lg:p-4">
      <span className="text-label text-text-muted">{label}</span>
      <span className="text-stat text-text tabular-nums">
        {typeof value === "number" ? value.toLocaleString("en-US") : value}
      </span>
      {sub ? <span className="text-caption text-text-muted">{sub}</span> : null}
    </Card>
  );
}

export function HighlightStat({
  label,
  value,
  sub,
}: {
  label: string;
  value: number;
  sub?: ReactNode;
}) {
  return (
    <Card tone="highlight" className="flex flex-col gap-1">
      <span className="text-label text-text-on-navy-muted">{label}</span>
      <span className="text-stat text-highlight tabular-nums">
        {value.toLocaleString("en-US")}
      </span>
      {sub ? (
        <span className="text-caption text-text-on-navy-muted">{sub}</span>
      ) : null}
    </Card>
  );
}
