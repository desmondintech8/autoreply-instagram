import type { Icon } from "@phosphor-icons/react";
import {
  Bell,
  Clock,
  Gauge,
  PlugsConnected,
  TrendUp,
  UserCircleMinus,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react/ssr";

// See planning/02-design.md#scr-11-alerts-list

export const alertIcons: Record<string, Icon> = {
  token_expiring: Clock,
  token_refresh_failed: WarningCircle,
  no_webhook: PlugsConnected,
  dm_failure: XCircle,
  follow_status_unavailable: UserCircleMinus,
  rate_limit: Gauge,
  post_spike: TrendUp,
};

export function alertIcon(type: string): Icon {
  return alertIcons[type] ?? Bell;
}

export function alertHref(type: string): string | null {
  if (type === "dm_failure" || type === "rate_limit") return null;
  if (type === "post_spike") return "/posts?sort=matched";
  return "/settings";
}
