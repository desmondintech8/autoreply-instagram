import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-10, C-12)
export function Card({
  className,
  tone = "default",
  ...props
}: ComponentProps<"div"> & { tone?: "default" | "highlight" }) {
  return (
    <div
      data-slot="card"
      className={cn(
        "rounded-md p-4 lg:p-6",
        tone === "default"
          ? "border border-border bg-surface text-text"
          : "bg-nav text-text-on-navy",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("mb-4 flex items-center justify-between gap-3", className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2 className={cn("text-section-title text-text", className)} {...props} />
  );
}

export function CardContent({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn(className)} {...props} />;
}
