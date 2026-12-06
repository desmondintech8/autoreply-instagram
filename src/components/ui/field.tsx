import { WarningCircle } from "@phosphor-icons/react/ssr";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-33)
export function FieldHelp({ className, ...props }: ComponentProps<"p">) {
  return (
    <p className={cn("text-caption text-text-muted", className)} {...props} />
  );
}

export function FieldError({
  className,
  children,
  ...props
}: ComponentProps<"p">) {
  return (
    <p
      className={cn(
        "flex items-center gap-1 text-caption text-danger",
        className,
      )}
      {...props}
    >
      <WarningCircle size={16} aria-hidden />
      {children}
    </p>
  );
}
