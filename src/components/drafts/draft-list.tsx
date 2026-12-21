"use client";

import { PencilSimple, Trash } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/sonner";
import { deleteDraftAction } from "./actions";
import { CaptionCheck } from "./caption-check";

// See planning/01-prd.md#f-022 and planning/decisions.md#D-038

export type DraftRowData = {
  id: number;
  keywords: string[];
  attachPhrase: string;
  createdLabel: string;
  createdAt: string;
  active: boolean;
};

export function DraftList({ drafts }: { drafts: DraftRowData[] }) {
  const router = useRouter();
  const [target, setTarget] = useState<DraftRowData | null>(null);
  const [pending, startTransition] = useTransition();

  function confirmDelete() {
    if (!target) return;
    const id = target.id;
    startTransition(async () => {
      const result = await deleteDraftAction(id);
      setTarget(null);
      if (result.ok) router.refresh();
      else toast.error(result.message);
    });
  }

  return (
    <section aria-labelledby="drafts-heading" className="flex flex-col gap-3">
      <h2 id="drafts-heading" className="text-card-title text-text">
        drafts
      </h2>
      <ul className="flex flex-col gap-2">
        {drafts.map((draft) => (
          <li
            key={draft.id}
            className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap gap-1">
                {draft.keywords.map((keyword) => (
                  <Badge key={keyword} tone="keyword">
                    {keyword}
                  </Badge>
                ))}
                {draft.active ? null : <Badge tone="neutral">paused</Badge>}
              </div>
              <p className="text-caption text-text-muted">
                attaches to the next post whose caption has "
                {draft.attachPhrase}" - created {draft.createdLabel}
              </p>
            </div>
            <Button variant="ghost" size="md" asChild>
              <Link
                href={`/posts/drafts/${draft.id}/edit`}
                aria-label={`edit draft ${draft.attachPhrase}`}
              >
                <PencilSimple aria-hidden />
                edit
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="md"
              aria-label={`delete draft ${draft.attachPhrase}`}
              onClick={() => setTarget(draft)}
            >
              <Trash aria-hidden />
              delete
            </Button>
          </li>
        ))}
      </ul>

      <CaptionCheck drafts={drafts} />

      <AlertDialog
        open={target !== null}
        onOpenChange={(open) => {
          if (!open) setTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>delete this draft?</AlertDialogTitle>
          <AlertDialogDescription>
            it won't attach to any post.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel autoFocus>keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={(event) => {
                event.preventDefault();
                confirmDelete();
              }}
            >
              delete draft
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
