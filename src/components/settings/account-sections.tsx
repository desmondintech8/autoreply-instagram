import {
  CheckCircle,
  InstagramLogo,
  WarningCircle,
} from "@phosphor-icons/react/ssr";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DAY_MS } from "@/lib/alerts/rows";
import { getEnv } from "@/lib/env";
import type { AccountSummary } from "@/lib/meta/account";
import { WEBHOOK_FIELDS } from "@/lib/meta/client";
import { CopyButton } from "./copy-button";
import { formatAbsolute, formatRelative } from "./format";

// See planning/02-design.md#scr-08-settings-token-health

export function ConnectionCard({ account }: { account: AccountSummary }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <InstagramLogo size={24} aria-hidden />@{account.username}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body">
          <dt className="text-text-muted">account id</dt>
          <dd className="font-mono text-mono">{account.igUserId}</dd>
          <dt className="text-text-muted">token</dt>
          <dd className="font-mono text-mono">
            {account.last4 ? `ending in ...${account.last4}` : "unreadable"}
          </dd>
        </dl>
        <ul className="flex flex-wrap gap-2">
          {WEBHOOK_FIELDS.split(",").map((field) => (
            <li key={field}>
              <Badge tone="success" icon={CheckCircle}>
                {field}
              </Badge>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function healthBadge(account: AccountSummary) {
  if (account.lastRefreshError) {
    return (
      <Badge tone="danger" icon={WarningCircle}>
        refresh failed
      </Badge>
    );
  }
  const expires = account.tokenExpiresAt?.getTime();
  if (expires !== undefined && expires - Date.now() < 7 * DAY_MS) {
    return (
      <Badge tone="warning" icon={WarningCircle}>
        expiring soon
      </Badge>
    );
  }
  return (
    <Badge tone="success" icon={CheckCircle}>
      healthy
    </Badge>
  );
}

export function TokenHealthCard({ account }: { account: AccountSummary }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>token health</CardTitle>
        {healthBadge(account)}
      </CardHeader>
      <CardContent className="grid gap-3">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body">
          <dt className="text-text-muted">expires</dt>
          <dd>
            {account.tokenExpiresAt
              ? `${formatAbsolute(account.tokenExpiresAt)} (${formatRelative(account.tokenExpiresAt)})`
              : account.refreshes
                ? "unknown"
                : "no expiry date"}
          </dd>
          {account.refreshes ? (
            <>
              <dt className="text-text-muted">last refresh</dt>
              <dd>
                {account.lastRefreshAt
                  ? `${formatAbsolute(account.lastRefreshAt)}, ${account.lastRefreshError ? "failed" : "worked"}`
                  : "not yet"}
              </dd>
            </>
          ) : null}
          {account.lastRefreshError ? (
            <>
              <dt className="text-text-muted">refresh error</dt>
              <dd className="font-mono text-danger text-mono">
                {account.lastRefreshError}
              </dd>
            </>
          ) : null}
          <dt className="text-text-muted">webhook last seen</dt>
          <dd>
            {account.webhookLastSeenAt
              ? `${formatRelative(account.webhookLastSeenAt)} (${formatAbsolute(account.webhookLastSeenAt)})`
              : "never"}
          </dd>
        </dl>
        <p className="text-caption text-text-muted">
          {account.refreshes
            ? "refresh runs daily"
            : "this kind of token doesn't need a refresh"}
        </p>
      </CardContent>
    </Card>
  );
}

export function WebhookPanel({ lastSeenAt }: { lastSeenAt: Date | null }) {
  const url = `${getEnv().APP_URL}/api/webhook`;
  return (
    <Card id="webhook" className="scroll-mt-20">
      <CardHeader>
        <CardTitle>webhook setup</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <div className="grid gap-1">
          <span className="text-label text-text">callback url</span>
          <div className="flex gap-2">
            <Input
              mono
              readOnly
              value={url}
              aria-label="webhook callback url"
            />
            <CopyButton value={url} label="copy webhook url" />
          </div>
        </div>
        <p className="text-body text-text">
          verify token: use the value of{" "}
          <code className="font-mono">META_VERIFY_TOKEN</code> from your env
          vars.
        </p>
        <p className="text-caption text-text-muted">
          last webhook:{" "}
          {lastSeenAt
            ? `${formatRelative(lastSeenAt)} (${formatAbsolute(lastSeenAt)})`
            : "none yet"}
        </p>
      </CardContent>
    </Card>
  );
}
