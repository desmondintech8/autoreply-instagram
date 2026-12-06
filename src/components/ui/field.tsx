import { WarningCircle } from "@phosphor-icons/react/ssr";
import type { ComponentProps, ReactNode } from "react";
import { Label } from "@/components/ui/label";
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

export function Field({
  id,
  label,
  error,
  help,
  required,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  help?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      {children}
      {error ? (
        <FieldError id={`${id}-error`}>{error}</FieldError>
      ) : help ? (
        <FieldHelp id={`${id}-help`}>{help}</FieldHelp>
      ) : null}
    </div>
  );
}
