import { Checks, Confetti } from "@phosphor-icons/react/ssr";
import { desc } from "drizzle-orm";
import Link from "next/link";
import { formatAbsolute, formatRelative } from "@/components/settings/format";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { alertHref, alertIcon } from "@/components/stats/alert-format";
import { Button } from "@/components/ui/button";
import { requireOwner } from "@/lib/auth/guard";
import { alerts, db } from "@/lib/db";
import { markAllReadAction, markReadAction } from "./actions";

// See planning/02-design.md#scr-11-alerts-list (CP-09)

export default async function AlertsPage() {
  await requireOwner();
  const rows = await db
    .select()
    .from(alerts)
    .orderBy(desc(alerts.createdAt))
    .limit(100);
  const hasUnread = rows.some((row) => row.readAt === null);

  return (
    <>
      <PageHeader
        title="alerts"
        actions={
          hasUnread ? (
            <form action={markAllReadAction}>
              <Button type="submit" variant="ghost">
                <Checks size={20} aria-hidden />
                mark all read
              </Button>
            </form>
          ) : null
        }
      />
      {rows.length === 0 ? (
        <EmptyState icon={Confetti} title="all clear">
          all clear. nothing needs you right now.
        </EmptyState>
      ) : (
        <ul className="max-w-180 divide-y divide-border overflow-hidden rounded-md border border-border bg-surface">
          {rows.map((row) => {
            const unread = row.readAt === null;
            const AlertIcon = alertIcon(row.type);
            const href = alertHref(row.type);
            return (
              <li key={row.id} className="flex items-start gap-3 px-4 py-3">
                <AlertIcon size={20} aria-hidden className="mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p
                    className={
                      unread
                        ? "text-body font-semibold text-text"
                        : "text-body text-text-muted"
                    }
                  >
                    {unread ? (
                      <>
                        <span
                          aria-hidden
                          className="mr-2 inline-block size-2 rounded-pill bg-nav"
                        />
                        <span className="sr-only">unread: </span>
                      </>
                    ) : null}
                    {row.message}
                  </p>
                  <p
                    className="text-caption text-text-muted"
                    title={formatAbsolute(row.createdAt)}
                  >
                    <time dateTime={row.createdAt.toISOString()}>
                      {formatRelative(row.createdAt)}
                    </time>
                    {" · "}
                    {formatAbsolute(row.createdAt)}
                    {href ? (
                      <>
                        {" · "}
                        <Link href={href} className="underline">
                          open settings
                        </Link>
                      </>
                    ) : null}
                  </p>
                </div>
                {unread ? (
                  <form action={markReadAction}>
                    <input type="hidden" name="id" value={row.id} />
                    <Button type="submit" variant="ghost" size="sm">
                      mark read
                    </Button>
                  </form>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
