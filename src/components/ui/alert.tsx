import type { Icon } from "@phosphor-icons/react";
import {
  CheckCircle,
  Info,
  Warning,
  WarningCircle,
  WifiSlash,
} from "@phosphor-icons/react/ssr";
import { cva } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-20)
const bannerVariants = cva(
  "flex w-full items-start gap-3 rounded-md border-l-4 p-4 text-body text-text",
  {
    variants: {
      tone: {
        info: "border-info bg-info-tint",
        success: "border-success bg-success-tint",
        warning: "border-warning bg-warning-tint",
        danger: "border-danger bg-danger-tint",
        neutral: "border-neutral bg-neutral-tint",
      },
    },
    defaultVariants: { tone: "info" },
  },
);

const toneIcon: Record<string, Icon> = {
  info: Info,
  success: CheckCircle,
  warning: Warning,
  danger: WarningCircle,
  neutral: WifiSlash,
};

const toneColor: Record<string, string> = {
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  neutral: "text-neutral",
};

export type BannerTone = "info" | "success" | "warning" | "danger" | "neutral";

export function Banner({
  className,
  tone = "info",
  icon,
  children,
  ...props
}: ComponentProps<"div"> & { tone?: BannerTone; icon?: Icon }) {
  const IconComponent = icon ?? toneIcon[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(bannerVariants({ tone }), className)}
      {...props}
    >
      <IconComponent
        size={20}
        aria-hidden
        className={cn("mt-0.5 shrink-0", toneColor[tone])}
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function BannerLead({ className, ...props }: ComponentProps<"strong">) {
  return <strong className={cn("font-bold", className)} {...props} />;
}

export function BannerLink({ className, ...props }: ComponentProps<"a">) {
  return (
    <a
      className={cn(
        "font-semibold underline underline-offset-2 hover:decoration-2",
        className,
      )}
      {...props}
    />
  );
}
