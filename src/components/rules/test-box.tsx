"use client";

import {
  CheckCircle,
  CircleNotch,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react/ssr";
import { useEffect, useId, useState } from "react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { matchComment } from "@/lib/rules/matcher";
import type { MatchMode, MatchResult } from "@/lib/rules/types";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-25)

type TestState =
  | { kind: "empty" }
  | { kind: "checking" }
  | { kind: "invalid"; message: string }
  | { kind: "done"; result: MatchResult };

function highlight(comment: string, keyword: string, mode: MatchMode) {
  if (mode === "regex") return comment;
  const at = comment.toLowerCase().indexOf(keyword.trim().toLowerCase());
  if (at < 0 || keyword.trim() === "") return comment;
  const end = at + keyword.trim().length;
  return (
    <>
      {comment.slice(0, at)}
      <mark className="bg-primary text-primary-foreground">
        {comment.slice(at, end)}
      </mark>
      {comment.slice(end)}
    </>
  );
}

export function TestBox({
  comment,
  onCommentChange,
  matchMode,
  keywords,
  patternError,
}: {
  comment: string;
  onCommentChange: (next: string) => void;
  matchMode: MatchMode;
  keywords: string[];
  patternError?: string;
}) {
  const id = useId();
  const [state, setState] = useState<TestState>({ kind: "empty" });

  useEffect(() => {
    if (comment.trim() === "") {
      setState({ kind: "empty" });
      return;
    }
    setState({ kind: "checking" });
    const timer = setTimeout(() => {
      if (matchMode === "regex" && patternError) {
        setState({ kind: "invalid", message: patternError });
        return;
      }
      setState({
        kind: "done",
        result: matchComment({ matchMode, keywords }, comment),
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [comment, matchMode, keywords, patternError]);

  return (
    <div className="grid gap-2">
      <Label htmlFor={`${id}-comment`}>test a comment</Label>
      <Textarea
        id={`${id}-comment`}
        value={comment}
        onChange={(event) => onCommentChange(event.target.value)}
        aria-describedby={`${id}-result`}
        dir="auto"
      />
      <div
        id={`${id}-result`}
        role="status"
        aria-live="polite"
        className={cn(
          "flex items-start gap-2 rounded-md p-3 text-body text-text",
          state.kind === "done" && state.result.matched && "bg-success-tint",
          state.kind === "done" && !state.result.matched && "bg-neutral-tint",
          state.kind === "invalid" && "bg-danger-tint",
          (state.kind === "empty" || state.kind === "checking") &&
            "text-text-muted",
        )}
      >
        {state.kind === "empty" ? (
          <span className="text-caption">type a comment to test</span>
        ) : state.kind === "checking" ? (
          <>
            <CircleNotch size={20} aria-hidden className="ui-spinner" />
            checking
          </>
        ) : state.kind === "invalid" ? (
          <>
            <WarningCircle
              size={20}
              aria-hidden
              className="shrink-0 text-danger"
            />
            <span className="font-mono text-mono break-words">
              {state.message}
            </span>
          </>
        ) : state.result.matched ? (
          <>
            <CheckCircle
              size={20}
              aria-hidden
              className="shrink-0 text-success"
            />
            <span className="grid min-w-0 gap-1">
              <strong>match</strong>
              <span dir="auto" className="break-words">
                {highlight(comment, state.result.keyword ?? "", matchMode)}
              </span>
              <span className="text-caption text-text-muted">
                matched keyword: {state.result.keyword}
              </span>
            </span>
          </>
        ) : (
          <>
            <XCircle size={20} aria-hidden className="shrink-0 text-neutral" />
            <strong>no match</strong>
          </>
        )}
      </div>
    </div>
  );
}
