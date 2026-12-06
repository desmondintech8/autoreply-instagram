"use client";

import { ArrowsClockwise } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";

// See planning/02-design.md#scr-04-posts-list

export function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="ghost"
      aria-label="refresh from instagram"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <ArrowsClockwise
        size={18}
        aria-hidden
        className={pending ? "animate-spin" : undefined}
      />
      <span className="hidden sm:inline">refresh from instagram</span>
    </Button>
  );
}
