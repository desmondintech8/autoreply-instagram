import { and, count, eq, isNull } from "drizzle-orm";
import { Banner, BannerLead, BannerLink } from "@/components/ui/alert";
import { db, rules } from "@/lib/db";
import { getAccount } from "@/lib/db/queries/account";
import { getEnv } from "@/lib/env";

// See planning/02-design.md#62-component-table (C-20) and planning/01-prd.md#f-011-token-and-health-monitoring

const DAY_MS = 86_400_000;

async function hasActiveRules(): Promise<boolean> {
  const [row] = await db
    .select({ n: count() })
    .from(rules)
    .where(and(eq(rules.active, true), isNull(rules.deletedAt)));
  return (row?.n ?? 0) > 0;
}

function formatDay(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: getEnv().OWNER_TIMEZONE,
  }).format(date);
}

export async function BannerStack() {
  const account = await getAccount();
  if (!account) {
    return (
      <Banner tone="neutral">
        <BannerLead>not connected.</BannerLead> add your instagram token to
        start sending DMs.{" "}
        <BannerLink href="/settings">open settings →</BannerLink>
      </Banner>
    );
  }

  const now = Date.now();
  const banners = [];

  if (account.lastRefreshError) {
    const stopOn = account.tokenExpiresAt
      ? ` DMs stop on ${formatDay(account.tokenExpiresAt)} if this isn't fixed.`
      : "";
    banners.push(
      <Banner key="refresh" tone="danger">
        <BannerLead>token refresh failed.</BannerLead> meta said:{" "}
        {account.lastRefreshError}.{stopOn}{" "}
        <BannerLink href="/settings">open settings →</BannerLink>
      </Banner>,
    );
  } else if (
    account.tokenExpiresAt &&
    account.tokenExpiresAt.getTime() - now <= 7 * DAY_MS
  ) {
    const days = Math.max(
      0,
      Math.ceil((account.tokenExpiresAt.getTime() - now) / DAY_MS),
    );
    banners.push(
      <Banner key="expiring" tone="warning">
        <BannerLead>
          token expires{" "}
          {days === 0 ? "today" : `in ${days} ${days === 1 ? "day" : "days"}`}.
        </BannerLead>{" "}
        {account.lastRefreshAt
          ? "the daily refresh will keep trying."
          : "generate a new one in your meta app and replace it."}{" "}
        <BannerLink href="/settings">open settings →</BannerLink>
      </Banner>,
    );
  }

  const lastSeen = account.webhookLastSeenAt;
  const quiet = !lastSeen || now - lastSeen.getTime() > 3 * DAY_MS;
  if (quiet && (await hasActiveRules())) {
    banners.push(
      lastSeen ? (
        <Banner key="webhook" tone="warning">
          <BannerLead>no webhooks in 3 days</BannerLead> while rules are live.
          check your meta app is live and subscribed.{" "}
          <BannerLink href="/settings">open settings →</BannerLink>
        </Banner>
      ) : (
        <Banner key="webhook" tone="warning">
          <BannerLead>no webhook has arrived yet.</BannerLead> finish the meta
          webhook setup so comments reach this app.{" "}
          <BannerLink href="/settings">open settings →</BannerLink>
        </Banner>
      ),
    );
  }

  return <>{banners}</>;
}
