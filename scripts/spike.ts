import { latestWebhookLogs } from "../src/lib/db/queries/webhook-log";
import {
  getMe,
  getUserProfile,
  listAssignedAccounts,
  listMedia,
  type MetaResult,
  sendPrivateReply,
  subscribeApp,
} from "../src/lib/meta/client";
import { isInstagramLoginToken } from "../src/lib/meta/version";

function token(): string {
  const value = process.env.IG_SPIKE_TOKEN;
  if (!value) {
    console.error("Set IG_SPIKE_TOKEN in the environment.");
    process.exit(1);
  }
  return value;
}

async function accountId(t: string): Promise<string> {
  if (!isInstagramLoginToken(t)) {
    const assigned = await listAssignedAccounts(t);
    if (!assigned.ok) throw new Error(assigned.error.message);
    const id = assigned.data.data?.[0]?.id;
    if (!id) throw new Error("No account id returned");
    return id;
  }
  const me = await getMe(t);
  if (!me.ok) throw new Error(me.error.message);
  const id = me.data.user_id ?? me.data.id;
  if (!id) throw new Error("No account id returned");
  return id;
}

function show(result: MetaResult<unknown>) {
  if (result.ok) console.log(JSON.stringify(result.data, null, 2));
  else {
    console.error(
      `Meta error ${result.error.code ?? "?"}: ${result.error.message}`,
    );
    process.exitCode = 1;
  }
}

async function main() {
  const [command, arg] = process.argv.slice(2);
  switch (command) {
    case "me":
      return show(
        isInstagramLoginToken(token())
          ? await getMe(token())
          : await listAssignedAccounts(token()),
      );
    case "media":
      return show(await listMedia(token(), await accountId(token()), 25));
    case "subscribe":
      return show(await subscribeApp(token(), await accountId(token())));
    case "private-reply": {
      if (!arg) throw new Error("usage: spike private-reply <commentId>");
      const t = token();
      const igUserId = await accountId(t);
      return show(
        await sendPrivateReply(t, igUserId, arg, {
          text: "Spike test: tap a button below.",
          buttons: [
            { type: "web_url", title: "Open link", url: "https://example.com" },
            {
              type: "postback",
              title: "I followed ✅",
              payload: "spike_followed",
            },
          ],
        }),
      );
    }
    case "profile": {
      if (!arg) throw new Error("usage: spike profile <igsid>");
      const result = await getUserProfile(token(), arg);
      if (result.ok) {
        console.log(
          `is_user_follow_business: ${result.data.is_user_follow_business ?? "(not returned)"}`,
        );
      }
      return show(result);
    }
    case "logs": {
      const rows = await latestWebhookLogs(20);
      for (const row of rows) {
        const short = JSON.stringify(row.payload).slice(0, 120);
        console.log(
          `${row.receivedAt.toISOString()}  ${row.field ?? "-"}  ${short}`,
        );
      }
      return process.exit(0);
    }
    default:
      console.error(
        "commands: me | media | subscribe | private-reply <commentId> | profile <igsid> | logs",
      );
      process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : "failed");
  process.exit(1);
});
