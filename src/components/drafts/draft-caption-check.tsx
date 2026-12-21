"use client";

import { CheckCircle, Warning, XCircle } from "@phosphor-icons/react/ssr";
import { useId, useState } from "react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { findPhrase } from "@/lib/rules/drafts";
import { cn } from "@/lib/utils";

// See planning/01-prd.md#f-022 and planning/decisions.md#D-044, D-045

export function DraftCaptionCheck({ phrase }: { phrase: string }) {
  const id = useId();
  const [caption, setCaption] = useState("");
  const trimmed = phrase.trim();
  const hit =
    caption.trim() === "" || trimmed === ""
      ? null
      : findPhrase(caption, trimmed);

  return (
    <div className="grid gap-2">
      <Label htmlFor={`${id}-caption`}>check a caption</Label>
      <Textarea
        id={`${id}-caption`}
        value={caption}
        onChange={(event) => setCaption(event.target.value)}
        aria-describedby={`${id}-result`}
        placeholder="paste the caption you plan to post"
        dir="auto"
      />
      <div
        id={`${id}-result`}
        role="status"
        aria-live="polite"
        className={cn(
          "grid gap-2 rounded-md p-3 text-body text-text",
          !hit && "text-text-muted",
          hit?.found && "bg-success-tint",
          hit && !hit.found && "bg-neutral-tint",
        )}
      >
        {trimmed === "" ? (
          <span className="text-caption">add a caption phrase first</span>
        ) : !hit ? (
          <span className="text-caption">nothing to check yet</span>
        ) : hit.found ? (
          <>
            <span className="flex items-start gap-2">
              <CheckCircle
                size={20}
                aria-hidden
                className="shrink-0 text-success"
              />
              <span className="grid min-w-0 gap-1">
                <strong>this caption picks up the draft</strong>
                <span className="text-caption text-text-muted">
                  it attaches when the first comment comes in.
                </span>
              </span>
            </span>
            {hit.insideLongerWord && hit.word ? (
              <span className="flex items-start gap-2 text-caption">
                <Warning
                  size={16}
                  aria-hidden
                  className="shrink-0 text-warning"
                />
                "{trimmed}" is found inside "{hit.word}". it still counts.
              </span>
            ) : null}
          </>
        ) : (
          <span className="flex items-start gap-2">
            <XCircle size={20} aria-hidden className="shrink-0 text-neutral" />
            <span className="grid min-w-0 gap-1">
              <strong>no "{trimmed}" in this caption</strong>
              <span className="text-caption text-text-muted">
                add it, or the draft keeps waiting.
              </span>
            </span>
          </span>
        )}
      </div>
    </div>
  );
}
