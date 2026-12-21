import { FilmReel } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { emptyRuleValues } from "@/components/rules/form-values";
import { RuleEditor } from "@/components/rules/rule-editor";
import { EmptyState } from "@/components/shell/empty-state";
import { Button } from "@/components/ui/button";
import { requireOwner } from "@/lib/auth/guard";
import { getAccount } from "@/lib/db/queries/account";
import { getDraft } from "@/lib/db/queries/rules";

// See planning/01-prd.md#f-022 and planning/decisions.md#D-045

export default async function EditDraftPage({
  params,
}: {
  params: Promise<{ draftId: string }>;
}) {
  await requireOwner();
  const { draftId } = await params;
  const id = /^\d{1,9}$/.test(draftId) ? Number(draftId) : null;
  const [draft, account] = await Promise.all([
    id === null ? null : getDraft(id),
    getAccount(),
  ]);

  if (!draft) {
    return (
      <EmptyState
        icon={FilmReel}
        title="draft not found"
        action={
          <Button asChild variant="ghost">
            <Link href="/posts">back to posts</Link>
          </Button>
        }
      >
        it was deleted or already attached to a post.
      </EmptyState>
    );
  }

  const defaults = emptyRuleValues();
  return (
    <RuleEditor
      key={draft.id}
      draft={{ id: draft.id, attachPhrase: draft.attachPhrase }}
      initial={{
        ...draft.values,
        publicReplyVariants:
          draft.values.publicReplyVariants.length > 0
            ? draft.values.publicReplyVariants
            : defaults.publicReplyVariants,
        gateText: draft.values.gateText || defaults.gateText,
      }}
      ruleExists
      username={account?.username ?? null}
    />
  );
}
