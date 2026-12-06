"use client";

import { X } from "@phosphor-icons/react/ssr";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-21, C-28) and #45-navigation-decision (LAY-05)
export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const SheetTitle = DialogPrimitive.Title;
export const SheetDescription = DialogPrimitive.Description;

const sheetVariants = cva("fixed z-50 flex flex-col text-text", {
  variants: {
    side: {
      bottom:
        "inset-x-0 bottom-0 max-h-[85vh] rounded-t-lg border border-border-strong bg-surface-raised shadow-float lg:inset-y-0 lg:right-0 lg:left-auto lg:max-h-none lg:w-105 lg:rounded-none",
      right:
        "inset-y-0 right-0 w-105 max-w-full border-l border-border-strong bg-surface-raised shadow-float",
      left: "on-navy inset-y-0 left-0 w-70 max-w-[85vw] bg-nav text-text-on-navy",
    },
  },
  defaultVariants: { side: "right" },
});

const motionBySide = {
  bottom: "sheet-bottom",
  right: "sheet-right",
  left: "sheet-left",
} as const;

export function SheetContent({
  className,
  children,
  side = "right",
  showClose = true,
  overlayClassName,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> &
  VariantProps<typeof sheetVariants> & {
    showClose?: boolean;
    overlayClassName?: string;
  }) {
  const resolved = side ?? "right";
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-motion="overlay"
        className={cn(
          "fixed inset-0 z-50",
          resolved === "left" ? "bg-scrim-drawer" : "bg-scrim",
          overlayClassName,
        )}
      />
      <DialogPrimitive.Content
        data-motion={
          resolved === "bottom" ? motionBySide.bottom : motionBySide[resolved]
        }
        className={cn(sheetVariants({ side: resolved }), className)}
        {...props}
      >
        {resolved === "bottom" ? (
          <div
            aria-hidden
            className="mx-auto mt-2 mb-1 h-1 w-10 shrink-0 rounded-pill bg-border-strong lg:hidden"
          />
        ) : null}
        {children}
        {showClose ? (
          <DialogPrimitive.Close
            aria-label="close"
            className={cn(
              "absolute top-2 right-2 inline-flex size-(--control-h) items-center justify-center rounded-md",
              resolved === "left"
                ? "text-text-on-navy hover:bg-nav-hover"
                : "text-text hover:bg-surface-muted",
            )}
          >
            <X size={20} aria-hidden />
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function SheetHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("grid gap-1 p-4 pr-14", className)} {...props} />;
}
