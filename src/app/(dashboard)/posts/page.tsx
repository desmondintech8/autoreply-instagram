import { FilmReel, InstagramLogo, Plus } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { DraftList } from "@/components/drafts/draft-list";
import { ExportButton } from "@/components/posts/export-button";
import { formatPostDate } from "@/components/posts/format";
import {
  PostList,
  type PostRowData,
  parsePostSort,
} from "@/components/posts/post-list";
import { RefreshButton } from "@/components/posts/refresh-button";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { Banner, BannerLead } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { requireOwner } from "@/lib/auth/guard";
import { listDrafts, listLiveRules } from "@/lib/db/queries/rules";
import { getEnv } from "@/lib/env";
import { getLatestMedia } from "@/lib/meta/media";

// See planning/02-design.md#scr-04-posts-list

export default async function PostsPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string | string[] }>;
}) {
  await requireOwner();
  const sort = parsePostSort((await searchParams).sort);
  const [media, liveRules, drafts] = await Promise.all([
    getLatestMedia(),
    listLiveRules(),
    listDrafts(),
  ]);
  const draftRows = drafts.map((draft) => ({
    id: draft.id,
    keywords: draft.values.keywords,
    attachPhrase: draft.attachPhrase,
    createdLabel: formatPostDate(draft.createdAt),
    createdAt: draft.createdAt.toISOString(),
    active: draft.active,
  }));

  if (media.status === "not_connected") {
    return (
      <>
        <PageHeader title="posts" />
        <EmptyState
          icon={InstagramLogo}
          title="no instagram account yet"
          action={
            <Button asChild>
              <Link href="/settings">connect instagram</Link>
            </Button>
          }
        >
          no instagram account yet. connect it to start sending DMs.
        </EmptyState>
      </>
    );
  }

  const ruleByMedia = new Map(liveRules.map((rule) => [rule.mediaId, rule]));
  const rows: PostRowData[] =
    media.status === "ok"
      ? media.posts.map((post) => {
          const rule = ruleByMedia.get(post.id);
          return {
            mediaId: post.id,
            caption: post.caption,
            mediaType: post.mediaType,
            thumbnailUrl: post.thumbnailUrl,
            postedAt: post.timestamp,
            ruleStatus: rule
              ? rule.values.active
                ? "active"
                : "paused"
              : "none",
          };
        })
      : liveRules.map((rule) => ({
          mediaId: rule.mediaId,
          caption: rule.mediaCaption,
          mediaType: rule.mediaType,
          thumbnailUrl: rule.mediaThumbnailUrl,
          postedAt: null,
          ruleStatus: rule.values.active ? "active" : "paused",
        }));

  return (
    <>
      <PageHeader
        title="posts"
        actions={
          <div className="flex flex-wrap justify-end gap-2">
            <ExportButton />
            <RefreshButton />
            <Button asChild>
              <Link href="/posts/drafts/new">
                <Plus size={20} aria-hidden />
                new draft rule
              </Link>
            </Button>
          </div>
        }
      />
      {media.status === "error" ? (
        <Banner tone="danger">
          <BannerLead>couldn't load posts from instagram.</BannerLead> meta
          said: {media.message}. showing the ones with rules.
        </Banner>
      ) : null}
      {draftRows.length > 0 ? <DraftList drafts={draftRows} /> : null}
      {rows.length === 0 ? (
        <EmptyState icon={FilmReel} title="no posts yet">
          no posts found. post a reel, then hit refresh.
        </EmptyState>
      ) : (
        <>
          <PostList rows={rows} sort={sort} />
          <p className="text-caption text-text-muted">
            dates in {getEnv().OWNER_TIMEZONE}
          </p>
        </>
      )}
    </>
  );
}
