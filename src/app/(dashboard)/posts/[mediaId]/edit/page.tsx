import { FilmReel } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { captionStart, formatPostDate } from "@/components/posts/format";
import {
  emptyRuleValues,
  type RuleFormValues,
} from "@/components/rules/form-values";
import { type EditorPost, RuleEditor } from "@/components/rules/rule-editor";
import { EmptyState } from "@/components/shell/empty-state";
import { Button } from "@/components/ui/button";
import { requireOwner } from "@/lib/auth/guard";
import { getAccount } from "@/lib/db/queries/account";
import { getLiveRuleByMedia, listRuleSources } from "@/lib/db/queries/rules";
import { getLatestMedia } from "@/lib/meta/media";

// See planning/02-design.md#scr-05-post-rule-editor

export default async function RuleEditorPage({
  params,
}: {
  params: Promise<{ mediaId: string }>;
}) {
  await requireOwner();
  const { mediaId } = await params;
  const [rule, media, account, sourceRows] = await Promise.all([
    getLiveRuleByMedia(mediaId),
    getLatestMedia(),
    getAccount(),
    listRuleSources(mediaId),
  ]);
  const sources = sourceRows.map((source) => ({
    id: source.id,
    label: `${captionStart(source.caption, 48)}${source.deleted ? " (deleted)" : ""}`,
    values: source.values,
  }));
  const livePost =
    media.status === "ok"
      ? media.posts.find((item) => item.id === mediaId)
      : undefined;

  if (!rule && !livePost) {
    return (
      <EmptyState
        icon={FilmReel}
        title="post not found"
        action={
          <Button asChild variant="ghost">
            <Link href="/posts">back to posts</Link>
          </Button>
        }
      >
        {media.status === "not_connected"
          ? "no instagram account yet. connect it to start sending DMs."
          : "couldn't find this post in your latest 25. go back and refresh."}
      </EmptyState>
    );
  }

  const caption = livePost?.caption ?? rule?.mediaCaption ?? null;
  const postedAt = livePost?.timestamp ?? null;
  const post: EditorPost = {
    mediaId,
    caption,
    mediaType: livePost?.mediaType ?? rule?.mediaType ?? null,
    thumbnailUrl: livePost?.thumbnailUrl ?? rule?.mediaThumbnailUrl ?? null,
    permalink: livePost?.permalink ?? rule?.mediaPermalink ?? null,
    label: postedAt
      ? `reel from ${formatPostDate(postedAt)}`
      : captionStart(caption, 40),
  };
  const initial: RuleFormValues = rule
    ? {
        ...rule.values,
        publicReplyVariants:
          rule.values.publicReplyVariants.length > 0
            ? rule.values.publicReplyVariants
            : emptyRuleValues().publicReplyVariants,
        gateText: rule.values.gateText || emptyRuleValues().gateText,
      }
    : emptyRuleValues();

  return (
    <RuleEditor
      key={rule?.id ?? "new"}
      post={post}
      initial={initial}
      ruleExists={rule !== null}
      username={account?.username ?? null}
      sources={sources}
    />
  );
}
