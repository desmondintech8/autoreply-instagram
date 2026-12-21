import { and, asc, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import type { RuleFormValues } from "@/components/rules/form-values";
import { db, rules } from "@/lib/db";
import { validateRule } from "@/lib/rules/validate";

// See planning/01-prd.md#f-004-reel-rules-mvp and planning/decisions.md#D-038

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
    mediaId: row.mediaId ?? "",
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
    .where(and(isNull(rules.deletedAt), isNotNull(rules.mediaId)))
    .orderBy(desc(rules.createdAt));
  return rows.map(toRecord);
}

export type RuleSource = {
  id: number;
  caption: string | null;
  deleted: boolean;
  values: RuleFormValues;
};

export async function listRuleSources(
  excludeMediaId: string,
  limit = 20,
): Promise<RuleSource[]> {
  const rows = await db
    .select()
    .from(rules)
    .where(
      and(isNotNull(rules.mediaId), sql`${rules.mediaId} <> ${excludeMediaId}`),
    )
    .orderBy(desc(rules.updatedAt), desc(rules.id))
    .limit(limit);
  return rows.map((row) => {
    const record = toRecord(row);
    return {
      id: record.id,
      caption: record.mediaCaption,
      deleted: row.deletedAt !== null,
      values: record.values,
    };
  });
}

export async function listLiveRuleMediaIds(): Promise<Set<string>> {
  const rows = await db
    .select({ mediaId: rules.mediaId })
    .from(rules)
    .where(and(isNull(rules.deletedAt), isNotNull(rules.mediaId)));
  return new Set(
    rows.flatMap((row) => (row.mediaId === null ? [] : [row.mediaId])),
  );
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

export type DraftRecord = {
  id: number;
  attachPhrase: string;
  createdAt: Date;
  active: boolean;
  values: RuleFormValues;
};

function toDraft(row: RuleRow): DraftRecord {
  return {
    id: row.id,
    attachPhrase: row.attachPhrase ?? row.keywords[0] ?? "",
    createdAt: row.createdAt,
    active: row.active,
    values: toRecord(row).values,
  };
}

export type CreateDraftResult =
  | { ok: true; id: number }
  | { ok: false; errors: Record<string, string> };

export async function createDraftRule(
  input: unknown,
  attachPhrase?: string | null,
): Promise<CreateDraftResult> {
  const checked = validateRule(input);
  if (!checked.ok) return checked;
  const phrase = attachPhrase?.trim() || checked.value.keywords[0];
  if (!phrase)
    return { ok: false, errors: { keywords: "Add at least 1 keyword" } };
  const [row] = await db
    .insert(rules)
    .values({
      ...toColumns(checked.value),
      mediaId: null,
      attachPhrase: phrase,
    })
    .returning({ id: rules.id });
  if (!row) throw new Error("insert returned no row");
  return { ok: true, id: row.id };
}

export async function listDrafts(options?: {
  activeOnly?: boolean;
}): Promise<DraftRecord[]> {
  const conditions = [isNull(rules.deletedAt), isNull(rules.mediaId)];
  if (options?.activeOnly) conditions.push(eq(rules.active, true));
  const rows = await db
    .select()
    .from(rules)
    .where(and(...conditions))
    .orderBy(asc(rules.createdAt), asc(rules.id));
  return rows.map(toDraft);
}

export async function hasActiveDraft(): Promise<boolean> {
  const [row] = await db
    .select({ id: rules.id })
    .from(rules)
    .where(
      and(
        isNull(rules.deletedAt),
        isNull(rules.mediaId),
        eq(rules.active, true),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function getDraft(id: number): Promise<DraftRecord | null> {
  const [row] = await db
    .select()
    .from(rules)
    .where(
      and(eq(rules.id, id), isNull(rules.deletedAt), isNull(rules.mediaId)),
    )
    .limit(1);
  return row ? toDraft(row) : null;
}

export async function updateDraft(
  id: number,
  values: RuleFormValues,
  attachPhrase: string,
): Promise<boolean> {
  const updated = await db
    .update(rules)
    .set({ ...toColumns(values), attachPhrase })
    .where(
      and(eq(rules.id, id), isNull(rules.deletedAt), isNull(rules.mediaId)),
    )
    .returning({ id: rules.id });
  return updated.length > 0;
}

export async function deleteDraft(id: number): Promise<boolean> {
  const updated = await db
    .update(rules)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(
      and(eq(rules.id, id), isNull(rules.deletedAt), isNull(rules.mediaId)),
    )
    .returning({ id: rules.id });
  return updated.length > 0;
}

export type AttachResult =
  | { ok: true }
  | { ok: false; reason: "draft_gone" | "post_has_rule" };

export async function attachDraftToMedia(
  draftId: number,
  media: MediaSnapshot,
): Promise<AttachResult> {
  try {
    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: rules.id })
        .from(rules)
        .where(and(eq(rules.mediaId, media.mediaId), isNull(rules.deletedAt)))
        .limit(1);
      if (existing)
        return { ok: false as const, reason: "post_has_rule" as const };
      const updated = await tx
        .update(rules)
        .set({ ...media, updatedAt: new Date() })
        .where(
          and(
            eq(rules.id, draftId),
            isNull(rules.deletedAt),
            isNull(rules.mediaId),
            sql`not exists (select 1 from ${rules} r2 where r2.media_id = ${media.mediaId} and r2.deleted_at is null)`,
          ),
        )
        .returning({ id: rules.id });
      if (updated.length === 0) {
        return { ok: false as const, reason: "draft_gone" as const };
      }
      return { ok: true as const };
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, reason: "post_has_rule" };
    throw error;
  }
}
