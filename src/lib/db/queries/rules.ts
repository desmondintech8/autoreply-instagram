import { and, desc, eq, isNull } from "drizzle-orm";
import type { RuleFormValues } from "@/components/rules/form-values";
import { db, rules } from "@/lib/db";

// See planning/01-prd.md#f-004-reel-rules-mvp

export type RuleRecord = {
  id: number;
  mediaId: string;
  mediaCaption: string | null;
  mediaPermalink: string | null;
  mediaThumbnailUrl: string | null;
  mediaType: string | null;
  values: RuleFormValues;
};

export type MediaSnapshot = {
  mediaId: string;
  mediaCaption: string | null;
  mediaPermalink: string | null;
  mediaThumbnailUrl: string | null;
  mediaType: string | null;
};

type RuleRow = typeof rules.$inferSelect;
type MatchModeValue = typeof rules.$inferInsert.matchMode;

function toRecord(row: RuleRow): RuleRecord {
  return {
    id: row.id,
    mediaId: row.mediaId,
    mediaCaption: row.mediaCaption,
    mediaPermalink: row.mediaPermalink,
    mediaThumbnailUrl: row.mediaThumbnailUrl,
    mediaType: row.mediaType,
    values: {
      matchMode: row.matchMode as RuleFormValues["matchMode"],
      keywords: row.keywords,
      dmText: row.dmText,
      resourceUrl: row.resourceUrl ?? "",
      buttonLabel: row.buttonLabel ?? "",
      followRequired: row.followRequired,
      gateText: row.gateText ?? "",
      publicReplyEnabled: row.publicReplyEnabled,
      publicReplyVariants: row.publicReplies,
      active: row.active,
    },
  };
}

function toColumns(values: RuleFormValues) {
  return {
    keywords: values.keywords,
    matchMode: values.matchMode as MatchModeValue,
    regex: null,
    dmText: values.dmText,
    buttonLabel: values.buttonLabel,
    resourceUrl: values.resourceUrl,
    followRequired: values.followRequired,
    gateText: values.followRequired ? values.gateText : null,
    publicReplyEnabled: values.publicReplyEnabled,
    publicReplies: values.publicReplyVariants,
    active: values.active,
    updatedAt: new Date(),
  };
}

function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } } | null;
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export async function getLiveRuleByMedia(
  mediaId: string,
): Promise<RuleRecord | null> {
  const [row] = await db
    .select()
    .from(rules)
    .where(and(eq(rules.mediaId, mediaId), isNull(rules.deletedAt)))
    .limit(1);
  return row ? toRecord(row) : null;
}

export async function listLiveRules(): Promise<RuleRecord[]> {
  const rows = await db
    .select()
    .from(rules)
    .where(isNull(rules.deletedAt))
    .orderBy(desc(rules.createdAt));
  return rows.map(toRecord);
}

export async function listLiveRuleMediaIds(): Promise<Set<string>> {
  const rows = await db
    .select({ mediaId: rules.mediaId })
    .from(rules)
    .where(isNull(rules.deletedAt));
  return new Set(rows.map((row) => row.mediaId));
}

export async function createRule(
  media: MediaSnapshot,
  values: RuleFormValues,
): Promise<{ ok: true; id: number } | { ok: false; reason: "duplicate" }> {
  try {
    const [row] = await db
      .insert(rules)
      .values({ ...toColumns(values), ...media })
      .returning({ id: rules.id });
    if (!row) throw new Error("insert returned no row");
    return { ok: true, id: row.id };
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, reason: "duplicate" };
    throw error;
  }
}

export async function updateRule(
  id: number,
  values: RuleFormValues,
): Promise<boolean> {
  const updated = await db
    .update(rules)
    .set(toColumns(values))
    .where(and(eq(rules.id, id), isNull(rules.deletedAt)))
    .returning({ id: rules.id });
  return updated.length > 0;
}

export async function setRuleActive(
  id: number,
  active: boolean,
): Promise<boolean> {
  const updated = await db
    .update(rules)
    .set({ active, updatedAt: new Date() })
    .where(and(eq(rules.id, id), isNull(rules.deletedAt)))
    .returning({ id: rules.id });
  return updated.length > 0;
}

export async function softDeleteRule(id: number): Promise<boolean> {
  const updated = await db
    .update(rules)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(rules.id, id), isNull(rules.deletedAt)))
    .returning({ id: rules.id });
  return updated.length > 0;
}
