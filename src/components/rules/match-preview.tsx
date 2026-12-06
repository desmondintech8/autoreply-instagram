"use client";

import { Check, X } from "@phosphor-icons/react/ssr";
import { useDeferredValue, useMemo } from "react";
import { buildPreview, MODE_HINT } from "@/lib/rules/preview";
import type { MatchMode } from "@/lib/rules/types";

// See planning/01-prd.md#8 (F-004.9) and planning/decisions.md#D-040

const MAX_PER_LIST = 8;

function SampleList({
  title,
  tone,
  items,
}: {
  title: string;
  tone: "match" | "miss";
  items: string[];
}) {
  const Icon = tone === "match" ? Check : X;
  return (
    <div className="grid min-w-0 content-start gap-1">
      <p className="text-label text-text">{title}</p>
      {items.length === 0 ? (
        <p className="text-caption text-text-muted">none</p>
      ) : (
        <ul className="grid gap-1">
          {items.map((text) => (
            <li
              key={text}
              className="flex items-start gap-1 text-caption text-text"
            >
              <Icon
                size={16}
                aria-hidden
                className={
                  tone === "match"
                    ? "shrink-0 text-success"
                    : "shrink-0 text-danger"
                }
              />
              <span
                dir="auto"
                className="min-w-0 whitespace-pre-wrap break-words"
              >
                {text.trim() === text ? text : `"${text}"`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function MatchPreview({
  matchMode,
  keywords,
  testText,
  patternError,
}: {
  matchMode: MatchMode;
  keywords: string[];
  testText: string;
  patternError?: string;
}) {
  const deferredKeywords = useDeferredValue(keywords);
  const deferredText = useDeferredValue(testText);
  const blocked = matchMode === "regex" && patternError !== undefined;

  const samples = useMemo(
    () =>
      blocked || deferredKeywords.length === 0
        ? []
        : buildPreview({ matchMode, keywords: deferredKeywords }, [
            deferredText,
          ]),
    [blocked, matchMode, deferredKeywords, deferredText],
  );

  const will = samples.filter((s) => s.matched).map((s) => s.text);
  const wont = samples.filter((s) => !s.matched).map((s) => s.text);

  return (
    <div className="grid gap-3 rounded-md bg-surface-muted p-3">
      <p className="text-caption text-text-muted">{MODE_HINT[matchMode]}</p>
      {samples.length === 0 ? (
        <p className="text-caption text-text-muted">
          {blocked
            ? "fix the pattern to see which comments match"
            : "add a keyword to see which comments match"}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2" aria-live="polite">
          <SampleList
            title="will match ✓"
            tone="match"
            items={will.slice(0, MAX_PER_LIST)}
          />
          <SampleList
            title="won't match ✗"
            tone="miss"
            items={wont.slice(0, MAX_PER_LIST)}
          />
        </div>
      )}
    </div>
  );
}
