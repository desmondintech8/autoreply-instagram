import { z } from "zod";

export const commentChangeValueSchema = z.looseObject({
  id: z.string().optional(),
  text: z.string().optional(),
  from: z
    .looseObject({ id: z.string(), username: z.string().optional() })
    .optional(),
  media: z
    .looseObject({ id: z.string(), media_product_type: z.string().optional() })
    .optional(),
  parent_id: z.string().optional(),
});

export const changeSchema = z.looseObject({
  field: z.string(),
  value: z.unknown(),
});

export const messagingItemSchema = z.looseObject({
  sender: z.looseObject({ id: z.string() }).optional(),
  recipient: z.looseObject({ id: z.string() }).optional(),
  timestamp: z.number().optional(),
  message: z
    .looseObject({
      mid: z.string().optional(),
      text: z.string().optional(),
      is_echo: z.boolean().optional(),
    })
    .optional(),
  postback: z
    .looseObject({
      mid: z.string().optional(),
      title: z.string().optional(),
      payload: z.string().optional(),
    })
    .optional(),
});

export const entrySchema = z.looseObject({
  id: z.string().optional(),
  time: z.number().optional(),
  changes: z.array(changeSchema).optional(),
  messaging: z.array(messagingItemSchema).optional(),
});

export const webhookEnvelopeSchema = z.looseObject({
  object: z.string(),
  entry: z.array(entrySchema),
});

export type CommentChangeValue = z.infer<typeof commentChangeValueSchema>;
export type MessagingItem = z.infer<typeof messagingItemSchema>;
export type WebhookEnvelope = z.infer<typeof webhookEnvelopeSchema>;

export type WebhookEvent = {
  field: string;
  entryId: string | null;
  payload: Record<string, unknown>;
};

export function toEvents(envelope: WebhookEnvelope): WebhookEvent[] {
  const events: WebhookEvent[] = [];
  for (const entry of envelope.entry) {
    const entryId = entry.id ?? null;
    for (const change of entry.changes ?? []) {
      events.push({ field: change.field, entryId, payload: change });
    }
    for (const item of entry.messaging ?? []) {
      const field = item.postback
        ? "messaging_postbacks"
        : item.message
          ? "messages"
          : "messaging";
      events.push({ field, entryId, payload: item });
    }
    if (!entry.changes?.length && !entry.messaging?.length) {
      events.push({ field: "entry", entryId, payload: entry });
    }
  }
  return events;
}
