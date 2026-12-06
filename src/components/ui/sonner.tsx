"use client";

import {
  CheckCircle,
  Info,
  Warning,
  WarningCircle,
  X,
} from "@phosphor-icons/react/ssr";
import { Toaster as Sonner, type ToasterProps } from "sonner";

// See planning/02-design.md#62-component-table (C-19)
export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-right"
      mobileOffset={{ bottom: 16 }}
      closeButton
      duration={4000}
      icons={{
        success: <CheckCircle size={20} aria-hidden className="text-success" />,
        info: <Info size={20} aria-hidden className="text-info" />,
        warning: <Warning size={20} aria-hidden className="text-warning" />,
        error: <WarningCircle size={20} aria-hidden className="text-danger" />,
        close: <X size={14} aria-hidden />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-3 rounded-md border border-border-strong bg-surface-raised p-4 text-body text-text shadow-float",
          title: "font-semibold",
          description: "text-caption text-text-muted",
          actionButton:
            "rounded-md bg-primary px-3 py-1.5 text-label text-primary-foreground",
          cancelButton:
            "rounded-md border border-text px-3 py-1.5 text-label text-text",
          closeButton:
            "absolute top-2 right-2 rounded-pill border border-border-strong bg-surface p-1 text-text",
        },
      }}
      {...props}
    />
  );
}

export { toast } from "sonner";
