"use client";

import * as LabelPrimitive from "@radix-ui/react-label";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-05)
export function RequiredMark() {
  return (
    <>
      <span aria-hidden className="ml-0.5 text-danger">
        *
      </span>
      <span className="sr-only"> required</span>
    </>
  );
}

export function Label({
  className,
  required = false,
  children,
  ...props
}: ComponentProps<typeof LabelPrimitive.Root> & { required?: boolean }) {
  return (
    <LabelPrimitive.Root
      className={cn("text-label text-text", className)}
      {...props}
    >
      {children}
      {required ? <RequiredMark /> : null}
    </LabelPrimitive.Root>
  );
}
