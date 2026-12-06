import { latestWebhookLogs } from "../src/lib/db/queries/webhook-log";
import {
  getMe,
  getUserProfile,
  listMedia,
  type MetaResult,
  sendPrivateReply,
  subscribeApp,
} from "../src/lib/meta/client";

function token(): string {
  const value = process.env.IG_SPIKE_TOKEN;
  if (!value) {
    console.error("Set IG_SPIKE_TOKEN in the environment.");
    process.exit(1);
  }
  return value;
}

function show<T>(result: MetaResult<T>) {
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
      return show(await getMe(token()));
    case "media":
      return show(await listMedia(token(), 25));
    case "subscribe":
      return show(await subscribeApp(token()));
    case "private-reply": {
      if (!arg) throw new Error("usage: spike private-reply <commentId>");
      const t = token();
      const me = await getMe(t);
      if (!me.ok) return show(me);
      const igUserId = me.data.user_id ?? me.data.id;
      if (!igUserId) throw new Error("No account id returned");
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
