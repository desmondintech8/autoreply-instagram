import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

// See planning/02-design.md#62-component-table (C-23)

export function EmptyState({
  icon: StateIcon,
  title,
  children,
  action,
}: {
  icon: Icon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="grid size-16 place-items-center rounded-pill bg-surface-highlight text-text">
        <StateIcon size={32} aria-hidden />
      </span>
      <h2 className="text-card-title text-text">{title}</h2>
      {children ? (
        <p className="max-w-sm text-body text-text-muted">{children}</p>
      ) : null}
      {action}
    </div>
  );
}
