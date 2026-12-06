import { Confetti } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { formatRelative } from "@/components/settings/format";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { alertIcon } from "./alert-format";

// See planning/02-design.md#scr-03-home

type PreviewAlert = {
  id: number;
  type: string;
  message: string;
  createdAt: Date;
};

export function AlertPreview({ alerts }: { alerts: PreviewAlert[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>recent alerts</CardTitle>
        <Link href="/alerts" className="text-label text-text underline">
          see all
        </Link>
      </CardHeader>
      {alerts.length === 0 ? (
        <p className="flex items-center gap-2 text-body text-text-muted">
          <Confetti size={20} aria-hidden />
          all clear. nothing needs you right now.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {alerts.map((alert) => {
            const AlertIcon = alertIcon(alert.type);
            return (
              <li key={alert.id} className="flex items-start gap-3 py-3">
                <AlertIcon size={20} aria-hidden className="mt-0.5 shrink-0" />
                <span className="min-w-0 flex-1 text-body text-text">
                  {alert.message}
                </span>
                <span className="shrink-0 text-caption text-text-muted">
                  {formatRelative(alert.createdAt)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
