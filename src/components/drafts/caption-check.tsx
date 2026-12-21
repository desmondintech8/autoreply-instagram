"use client";

import { CheckCircle, Warning, XCircle } from "@phosphor-icons/react/ssr";
import { useId, useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { checkCaption } from "@/lib/rules/drafts";
import { cn } from "@/lib/utils";
import type { DraftRowData } from "./draft-list";

// See planning/01-prd.md#f-022 and planning/decisions.md#D-044

export function CaptionCheck({ drafts }: { drafts: DraftRowData[] }) {
  const id = useId();
  const [caption, setCaption] = useState("");

  const items = useMemo(
    () => drafts.map((d) => ({ ...d, createdAt: new Date(d.createdAt) })),
    [drafts],
  );

  const check = useMemo(
    () =>
      caption.trim() === "" ? null : checkCaption(items, caption, new Date()),
    [items, caption],
  );

  const winner = check?.attaches ?? null;
  const notes = check
    ? check.rows.flatMap(({ draft, hit }) => {
        if (!hit.found) return [];
        const out: string[] = [];
        if (!draft.active) {
          out.push(
            `"${draft.attachPhrase}" is in the caption, but that draft is paused.`,
          );
        } else if (winner && winner.id !== draft.id) {
          out.push(
            `"${draft.attachPhrase}" is in the caption too. the older "${winner.attachPhrase}" draft goes first; "${draft.attachPhrase}" waits for a later post.`,
          );
        }
        if (hit.insideLongerWord && hit.word) {
          out.push(
            `"${draft.attachPhrase}" is found inside "${hit.word}". it still counts.`,
          );
        }
        return out;
      })
    : [];
  const activePhrases = drafts
    .filter((d) => d.active)
    .map((d) => `"${d.attachPhrase}"`);

  return (
    <div className="grid gap-2 rounded-lg border border-border bg-surface p-3">
      <Label htmlFor={`${id}-caption`}>check a caption</Label>
      <p id={`${id}-help`} className="text-caption text-text-muted">
        paste the caption you plan to post to see which draft picks it up.
      </p>
      <Textarea
        id={`${id}-caption`}
        value={caption}
        onChange={(event) => setCaption(event.target.value)}
        aria-describedby={`${id}-help ${id}-result`}
        dir="auto"
      />
      <div
        id={`${id}-result`}
        role="status"
        aria-live="polite"
        className={cn(
          "grid gap-2 rounded-md p-3 text-body text-text",
          !check && "text-text-muted",
          check && winner && "bg-success-tint",
          check && !winner && "bg-neutral-tint",
        )}
      >
        {!check ? (
          <span className="text-caption">nothing to check yet</span>
        ) : winner ? (
          <span className="flex items-start gap-2">
            <CheckCircle
              size={20}
              aria-hidden
              className="shrink-0 text-success"
            />
            <span className="grid min-w-0 gap-1">
              <strong>picks up the "{winner.attachPhrase}" draft</strong>
              <span className="text-caption text-text-muted">
                keywords: {winner.keywords.join(", ")}
              </span>
            </span>
          </span>
        ) : (
          <span className="flex items-start gap-2">
            <XCircle size={20} aria-hidden className="shrink-0 text-neutral" />
            <span className="grid min-w-0 gap-1">
              <strong>no draft picks this up</strong>
              {activePhrases.length > 0 ? (
                <span className="text-caption text-text-muted">
                  put {activePhrases.join(" or ")} in the caption.
                </span>
              ) : null}
            </span>
          </span>
        )}
        {notes.map((note) => (
          <span key={note} className="flex items-start gap-2 text-caption">
            <Warning size={16} aria-hidden className="shrink-0 text-warning" />
            {note}
          </span>
        ))}
      </div>
    </div>
  );
}
