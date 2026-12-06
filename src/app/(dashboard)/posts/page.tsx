import { FilmReel } from "@phosphor-icons/react/ssr";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";

// See planning/02-design.md#62-component-table (CP-04)

export default function PostsPage() {
  return (
    <>
      <PageHeader title="posts" />
      <EmptyState icon={FilmReel} title="no posts yet">
        no posts found. post a reel, then hit refresh.
      </EmptyState>
    </>
  );
}
