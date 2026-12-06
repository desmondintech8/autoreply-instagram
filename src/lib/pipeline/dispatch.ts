import type { WebhookEvent } from "@/lib/meta/payloads";
import { type CommentJob, ingestComment } from "./on-comment";
import { handlePostback } from "./on-postback";

// See planning/decisions.md#D-026 and planning/03-tech-stack.md

export async function ingestEvents(
  events: WebhookEvent[],
): Promise<() => Promise<void>> {
  const jobs: CommentJob[] = [];
  for (const event of events) {
    if (event.field !== "comments") continue;
    try {
      const job = await ingestComment(event);
      if (job) jobs.push(job);
    } catch {}
  }
  return async () => {
    for (const event of events) {
      if (event.field !== "messaging_postbacks") continue;
      try {
        await handlePostback(event);
      } catch {}
    }
    await Promise.allSettled(jobs.map((job) => job()));
  };
}
