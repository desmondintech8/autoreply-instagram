import type { Icon } from "@phosphor-icons/react";
import {
  Circle,
  ClockCounterClockwise,
  CopySimple,
  Gauge,
  HourglassMedium,
  Lightning,
  LockKey,
  LockKeyOpen,
  PaperPlaneTilt,
  Pause,
  Trash,
  XCircle,
} from "@phosphor-icons/react/ssr";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// See planning/02-design.md#24-event-outcome-status-always-text--icon-never-colour-alone
export const badgeVariants = cva(
  "inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-pill px-2 text-caption",
  {
    variants: {
      tone: {
        success: "bg-success-tint text-success",
        info: "bg-info-tint text-info",
        warning: "bg-warning-tint text-warning",
        danger: "bg-danger-tint text-danger",
        neutral: "bg-neutral-tint text-neutral",
        outline: "border border-border-strong bg-surface text-neutral",
        keyword: "h-8 bg-surface-highlight px-3 text-label text-text",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export function Badge({
  className,
  tone,
  icon: IconComponent,
  children,
  ...props
}: ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { icon?: Icon }) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props}>
      {IconComponent ? <IconComponent size={14} aria-hidden /> : null}
      {children}
    </span>
  );
}

export const outcomeBadges = {
  sent: { label: "sent", tone: "success", icon: PaperPlaneTilt },
  unlocked: { label: "unlocked", tone: "success", icon: LockKeyOpen },
  gate_pending: { label: "gate pending", tone: "info", icon: HourglassMedium },
  gate_exhausted: { label: "gate exhausted", tone: "warning", icon: LockKey },
  failed: { label: "failed", tone: "danger", icon: XCircle },
  skipped_duplicate: { label: "duplicate", tone: "neutral", icon: CopySimple },
  skipped_rate_limit: { label: "rate limited", tone: "warning", icon: Gauge },
  skipped_expired: {
    label: "too old",
    tone: "neutral",
    icon: ClockCounterClockwise,
  },
} as const;

export const ruleStatusBadges = {
  active: { label: "active", tone: "success", icon: Lightning },
  paused: { label: "paused", tone: "neutral", icon: Pause },
  none: { label: "no rule", tone: "outline", icon: Circle },
  deleted: { label: "rule deleted", tone: "neutral", icon: Trash },
} as const;

export type Outcome = keyof typeof outcomeBadges;
export type RuleStatus = keyof typeof ruleStatusBadges;

export function OutcomeBadge({
  outcome,
  ...props
}: Omit<ComponentProps<"span">, "children"> & { outcome: Outcome }) {
  const spec = outcomeBadges[outcome];
  return (
    <Badge tone={spec.tone} icon={spec.icon} {...props}>
      {spec.label}
    </Badge>
  );
}

export function RuleStatusBadge({
  status,
  ...props
}: Omit<ComponentProps<"span">, "children"> & { status: RuleStatus }) {
  const spec = ruleStatusBadges[status];
  return (
    <Badge tone={spec.tone} icon={spec.icon} {...props}>
      {spec.label}
    </Badge>
  );
}
