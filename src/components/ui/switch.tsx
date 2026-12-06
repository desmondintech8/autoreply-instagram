"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-09)
export function Switch({
  className,
  ...props
}: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-pill border border-border-strong bg-surface-muted transition-colors duration-(--duration-base) hover:border-text disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-secondary data-[state=checked]:bg-secondary",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="pointer-events-none block size-4 translate-x-[3px] rounded-pill bg-border-strong transition-transform duration-(--duration-base) ease-standard data-[state=checked]:translate-x-[23px] data-[state=checked]:bg-primary" />
    </SwitchPrimitive.Root>
  );
}
