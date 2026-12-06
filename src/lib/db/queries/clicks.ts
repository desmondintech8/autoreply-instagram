import { and, eq, isNull } from "drizzle-orm";
import { clicks, db, events, rules } from "@/lib/db";

export const LINK_CODE_PATTERN = /^[A-Za-z0-9_-]{22}$/;

export async function findLinkTarget(code: string) {
  const [row] = await db
    .select({ eventId: events.id, resourceUrl: rules.resourceUrl })
    .from(events)
    .innerJoin(rules, eq(rules.id, events.ruleId))
    .where(and(eq(events.linkCode, code), isNull(rules.deletedAt)))
    .limit(1);
  return row ?? null;
}

export async function insertClick(eventId: number) {
  await db.insert(clicks).values({ eventId });
}
