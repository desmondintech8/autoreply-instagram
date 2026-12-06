import { Plugs } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";

// See planning/02-design.md#scr-03-home (CP-01)

export default function HomePage() {
  return (
    <>
      <PageHeader title="home" />
      <EmptyState
        icon={Plugs}
        title="nothing connected yet"
        action={
          <Button asChild>
            <Link href="/settings">connect instagram →</Link>
          </Button>
        }
      >
        no instagram account yet. connect it to start sending DMs.
      </EmptyState>
    </>
  );
}
