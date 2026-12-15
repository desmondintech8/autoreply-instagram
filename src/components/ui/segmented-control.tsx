"use client";

import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-11)
export function SegmentedControl({
  className,
  ...props
}: Omit<
  Extract<ComponentProps<typeof ToggleGroupPrimitive.Root>, { type: "single" }>,
  "type"
>) {
  return (
    <ToggleGroupPrimitive.Root
      type="single"
      data-slot="segmented-control"
      className={cn(
        "inline-flex items-center gap-1 rounded-pill border border-border-strong bg-surface p-0.5",
        className,
      )}
      {...props}
    />
  );
}

export function SegmentedItem({
  className,
  ...props
}: ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return (
    <ToggleGroupPrimitive.Item
      className={cn(
        "inline-flex h-(--control-h-segment) items-center justify-center gap-2 whitespace-nowrap rounded-pill border border-transparent px-4 text-label text-text hover:bg-surface-muted disabled:opacity-50 data-[state=on]:border-text data-[state=on]:bg-primary data-[state=on]:font-bold data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary",
        className,
      )}
      {...props}
    />
  );
}
