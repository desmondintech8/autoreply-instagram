import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { fieldClasses } from "./input";

// See planning/02-design.md#62-component-table (C-06)
export function Textarea({
  className,
  mono = false,
  ...props
}: ComponentProps<"textarea"> & { mono?: boolean }) {
  return (
    <textarea
      data-slot="textarea"
      rows={3}
      className={cn(
        fieldClasses,
        "min-h-[calc(3lh+1.5rem)] py-3 [field-sizing:content] max-h-[calc(8lh+1.5rem)]",
        mono && "font-mono lg:text-mono",
        className,
      )}
      {...props}
    />
  );
}
