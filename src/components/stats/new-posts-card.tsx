import Link from "next/link";
import {
  captionStart,
  formatPostDate,
  mediaTypeLabel,
} from "@/components/posts/format";
import { PostThumbnail } from "@/components/posts/post-thumbnail";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import type { MediaPost } from "@/lib/meta/media";

// See planning/01-prd.md#f-015-new-post-nudge and planning/01-prd.md#7-checklist (CL-011)

export function NewPostsCard({ posts }: { posts: MediaPost[] }) {
  if (posts.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>new posts without a rule</CardTitle>
      </CardHeader>
      <ul className="divide-y divide-border">
        {posts.map((post) => (
          <li key={post.id} className="flex items-center gap-3 py-3">
            <PostThumbnail
              url={post.thumbnailUrl}
              alt=""
              mediaType={post.mediaType}
            />
            <span className="grid min-w-0 flex-1 gap-1">
              <span className="line-clamp-1 text-body text-text">
                {captionStart(post.caption)}
              </span>
              <span className="text-caption text-text-muted">
                {mediaTypeLabel(post.mediaType)}
                {post.timestamp ? ` · ${formatPostDate(post.timestamp)}` : ""}
              </span>
            </span>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/posts/${encodeURIComponent(post.id)}/edit`}>
                add rule
              </Link>
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
