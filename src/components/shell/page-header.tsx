import type { ReactNode } from "react";

// See planning/02-design.md#4-layout

export function PageHeader({
  title,
  actions,
}: {
  title: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h1 className="text-page-title text-text">{title}</h1>
      {actions}
    </div>
  );
}
