"use client";

import { ClockCounterClockwise, Copy } from "@phosphor-icons/react/ssr";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { RuleFormValues } from "./form-values";

// See planning/01-prd.md#f-015-rule-helpers

export type StarterSource = {
  id: number;
  label: string;
  values: RuleFormValues;
};

export function RuleStarter({
  sources,
  onPick,
}: {
  sources: StarterSource[];
  onPick: (source: StarterSource) => void;
}) {
  const uid = useId();
  const last = sources[0];
  if (!last) return null;

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className="grid gap-3 rounded-md border border-border bg-surface p-4"
    >
      <div className="grid gap-0.5">
        <h2 id={`${uid}-title`} className="text-label text-text">
          start from an earlier rule
        </h2>
        <p className="text-caption text-text-muted">
          copies the DM, link, follow gate and replies. tweak the keywords
          after.
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPick(last)}
          className="sm:shrink-0"
        >
          <ClockCounterClockwise size={16} aria-hidden />
          use my last rule
        </Button>
        {sources.length > 1 ? (
          <Select
            value=""
            onValueChange={(value) => {
              const found = sources.find((s) => String(s.id) === value);
              if (found) onPick(found);
            }}
          >
            <SelectTrigger
              aria-label="copy from another post"
              className="min-w-0 flex-1"
            >
              <span className="inline-flex min-w-0 items-center gap-2">
                <Copy size={16} aria-hidden className="shrink-0" />
                <SelectValue placeholder="copy from another post" />
              </span>
            </SelectTrigger>
            <SelectContent>
              {sources.map((source) => (
                <SelectItem key={source.id} value={String(source.id)}>
                  {source.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>
    </section>
  );
}
