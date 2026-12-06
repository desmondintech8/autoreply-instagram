import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-24)
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      data-slot="skeleton"
      className={cn("ui-skeleton rounded-md bg-surface-muted", className)}
      {...props}
    />
  );
}
