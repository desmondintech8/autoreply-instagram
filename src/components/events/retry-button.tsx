"use client";

import { ArrowClockwise } from "@phosphor-icons/react/ssr";
import { useTransition } from "react";
import { retryEventAction } from "@/app/(dashboard)/posts/[mediaId]/actions";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";

// See planning/01-prd.md#f-019

export function RetryButton({
  eventId,
  username,
}: {
  eventId: number;
  username: string | null;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      loading={pending}
      loadingLabel="retrying"
      aria-label={`retry DM to ${username ? `@${username}` : "this commenter"}`}
      onClick={() =>
        startTransition(async () => {
          const result = await retryEventAction(eventId);
          if (result.ok) toast.success(result.message);
          else toast.error(result.message);
        })
      }
    >
      <ArrowClockwise size={16} aria-hidden />
      retry
    </Button>
  );
}
