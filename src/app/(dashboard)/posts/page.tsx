import { FilmReel, InstagramLogo } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { PostList, type PostRowData } from "@/components/posts/post-list";
import { RefreshButton } from "@/components/posts/refresh-button";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { Banner, BannerLead } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { requireOwner } from "@/lib/auth/guard";
import { listLiveRules } from "@/lib/db/queries/rules";
import { getEnv } from "@/lib/env";
import { getLatestMedia } from "@/lib/meta/media";

// See planning/02-design.md#scr-04-posts-list

export default async function PostsPage() {
  await requireOwner();
  const [media, liveRules] = await Promise.all([
    getLatestMedia(),
    listLiveRules(),
  ]);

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
      <PageHeader title="posts" actions={<RefreshButton />} />
      {media.status === "error" ? (
        <Banner tone="danger">
          <BannerLead>couldn't load posts from instagram.</BannerLead> meta
          said: {media.message}. showing the ones with rules.
        </Banner>
      ) : null}
      {rows.length === 0 ? (
        <EmptyState icon={FilmReel} title="no posts yet">
          no posts found. post a reel, then hit refresh.
        </EmptyState>
      ) : (
        <>
          <PostList rows={rows} />
          <p className="text-caption text-text-muted">
            dates in {getEnv().OWNER_TIMEZONE}
          </p>
        </>
      )}
    </>
  );
}
