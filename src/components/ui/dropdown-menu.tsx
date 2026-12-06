"use client";

import { CaretRight, Check } from "@phosphor-icons/react/ssr";
import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-08 menu styling) and #43-elevation-flat (EL-2)
export const DropdownMenu = DropdownPrimitive.Root;
export const DropdownMenuTrigger = DropdownPrimitive.Trigger;
export const DropdownMenuGroup = DropdownPrimitive.Group;

export function DropdownMenuContent({
  className,
  sideOffset = 4,
  ...props
}: ComponentProps<typeof DropdownPrimitive.Content>) {
  return (
    <DropdownPrimitive.Portal>
      <DropdownPrimitive.Content
        data-motion="pop"
        sideOffset={sideOffset}
        className={cn(
          "z-50 min-w-40 rounded-md border border-border-strong bg-surface-raised p-1 text-text shadow-float",
          className,
        )}
        {...props}
      />
    </DropdownPrimitive.Portal>
  );
}

const itemClasses =
  "relative flex h-(--control-h) cursor-default select-none items-center gap-2 rounded-sm px-3 text-body outline-none data-[disabled]:opacity-50 data-[highlighted]:bg-surface-muted";

export function DropdownMenuItem({
  className,
  destructive = false,
  ...props
}: ComponentProps<typeof DropdownPrimitive.Item> & { destructive?: boolean }) {
  return (
    <DropdownPrimitive.Item
      className={cn(itemClasses, destructive && "text-danger", className)}
      {...props}
    />
  );
}

export function DropdownMenuCheckboxItem({
  className,
  children,
  ...props
}: ComponentProps<typeof DropdownPrimitive.CheckboxItem>) {
  return (
    <DropdownPrimitive.CheckboxItem
      className={cn(itemClasses, "pr-8", className)}
      {...props}
    >
      {children}
      <DropdownPrimitive.ItemIndicator className="absolute right-3">
        <Check size={16} aria-hidden />
      </DropdownPrimitive.ItemIndicator>
    </DropdownPrimitive.CheckboxItem>
  );
}

export function DropdownMenuSubTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof DropdownPrimitive.SubTrigger>) {
  return (
    <DropdownPrimitive.SubTrigger
      className={cn(itemClasses, "justify-between", className)}
      {...props}
    >
      {children}
      <CaretRight size={16} aria-hidden />
    </DropdownPrimitive.SubTrigger>
  );
}

export const DropdownMenuSub = DropdownPrimitive.Sub;

export function DropdownMenuLabel({
  className,
  ...props
}: ComponentProps<typeof DropdownPrimitive.Label>) {
  return (
    <DropdownPrimitive.Label
      className={cn("px-3 py-2 text-caption text-text-muted", className)}
      {...props}
    />
  );
}

export function DropdownMenuSeparator({
  className,
  ...props
}: ComponentProps<typeof DropdownPrimitive.Separator>) {
  return (
    <DropdownPrimitive.Separator
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}
