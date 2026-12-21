import { captionStart } from "@/components/posts/format";
import { emptyRuleValues } from "@/components/rules/form-values";
import { RuleEditor } from "@/components/rules/rule-editor";
import { requireOwner } from "@/lib/auth/guard";
import { getAccount } from "@/lib/db/queries/account";
import { listRuleSources } from "@/lib/db/queries/rules";

// See planning/01-prd.md#f-022 and planning/decisions.md#D-045

export default async function NewDraftPage() {
  await requireOwner();
  const [account, sourceRows] = await Promise.all([
    getAccount(),
    listRuleSources(""),
  ]);
  const sources = sourceRows.map((source) => ({
    id: source.id,
    label: `${captionStart(source.caption, 48)}${source.deleted ? " (deleted)" : ""}`,
    values: source.values,
  }));

  return (
    <RuleEditor
      draft={{ id: null, attachPhrase: "" }}
      initial={emptyRuleValues()}
      ruleExists={false}
      username={account?.username ?? null}
      sources={sources}
    />
  );
}
