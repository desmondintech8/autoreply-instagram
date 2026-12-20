import { InstagramLogo } from "@phosphor-icons/react/ssr";
import {
  ConnectionCard,
  TokenHealthCard,
  WebhookPanel,
} from "@/components/settings/account-sections";
import { ConnectForm } from "@/components/settings/connect-form";
import { McpPanel } from "@/components/settings/mcp-panel";
import { PushPanel } from "@/components/settings/push-panel";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { pushConfigured } from "@/lib/alerts/push";
import { requireOwner } from "@/lib/auth/guard";
import { getEnv } from "@/lib/env";
import { getAccountSummary } from "@/lib/meta/account";

// See planning/02-design.md#scr-07-settings-instagram-connection

export default async function SettingsPage() {
  await requireOwner();
  const account = await getAccountSummary();

  return (
    <>
      <PageHeader title="settings" />
      <div className="mt-6 grid max-w-180 gap-6">
        {account ? (
          <>
            <ConnectionCard account={account} />
            <ConnectForm connectedLast4={account.last4 ?? "????"} />
            <TokenHealthCard account={account} />
          </>
        ) : (
          <>
            <EmptyState icon={InstagramLogo} title="no instagram account yet">
              no instagram account yet. connect it to start sending DMs.
            </EmptyState>
            <ConnectForm connectedLast4={null} />
          </>
        )}
        <WebhookPanel lastSeenAt={account?.webhookLastSeenAt ?? null} />
        <PushPanel
          publicKey={
            pushConfigured() ? (getEnv().VAPID_PUBLIC_KEY ?? null) : null
          }
        />
        <McpPanel />
      </div>
    </>
  );
}
