import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-05)
export const fieldClasses =
  "w-full rounded-md border border-border-strong bg-surface px-3 text-body-lg text-text placeholder:text-text-muted hover:border-text disabled:cursor-not-allowed disabled:opacity-50 read-only:bg-surface-muted aria-invalid:border-danger aria-invalid:focus-visible:border-2 lg:text-body";

export function Input({
  className,
  type = "text",
  mono = false,
  ...props
}: ComponentProps<"input"> & { mono?: boolean }) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        fieldClasses,
        "h-(--control-h)",
        mono && "font-mono lg:text-mono",
        className,
      )}
      {...props}
    />
  );
}
