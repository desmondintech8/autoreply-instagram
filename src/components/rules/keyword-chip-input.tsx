"use client";

import { X } from "@phosphor-icons/react/ssr";
import {
  type ClipboardEvent,
  type KeyboardEvent,
  useRef,
  useState,
} from "react";
import { FieldError, FieldHelp } from "@/components/ui/field";
import { MAX_KEYWORDS } from "@/lib/rules/types";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-07)

export function KeywordChipInput({
  id,
  value,
  onChange,
  onBlur,
  error,
}: {
  id: string;
  value: string[];
  onChange: (next: string[]) => void;
  onBlur?: () => void;
  error?: string;
}) {
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const full = value.length >= MAX_KEYWORDS;

  function add(raw: string[]) {
    const next = [...value];
    let message: string | null = null;
    for (const part of raw) {
      const word = part.trim();
      if (word === "") continue;
      if (next.length >= MAX_KEYWORDS) {
        message = "max 20";
        break;
      }
      if (next.some((item) => item.toLowerCase() === word.toLowerCase())) {
        message = "already added";
        continue;
      }
      next.push(word);
    }
    setNotice(message);
    onChange(next);
  }

  function commit() {
    if (draft.trim() === "") return;
    add([draft]);
    setDraft("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit();
    } else if (event.key === "Backspace" && draft === "" && value.length > 0) {
      event.preventDefault();
      chipRefs.current[value.length - 1]?.focus();
    }
  }

  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData("text");
    if (!/[,\n]/.test(text)) return;
    event.preventDefault();
    add(text.split(/[,\n]/));
  }

  function remove(index: number) {
    onChange(value.filter((_, i) => i !== index));
    setNotice(null);
    inputRef.current?.focus();
  }

  function onChipKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      remove(index);
    }
  }

  const describedBy = error ? `${id}-error` : `${id}-help`;

  return (
    <div className="grid gap-2">
      <div
        className={cn(
          "flex min-h-(--control-h) flex-wrap items-center gap-2 rounded-md border bg-surface px-3 py-2 hover:border-text focus-within:border-text",
          error ? "border-danger" : "border-border-strong",
        )}
      >
        <ul className="contents">
          {value.map((keyword, index) => (
            <li
              key={keyword}
              className="inline-flex h-8 items-center gap-1 rounded-pill bg-surface-highlight pr-1 pl-3 text-label text-text"
            >
              <span dir="auto">{keyword}</span>
              <button
                type="button"
                ref={(node) => {
                  chipRefs.current[index] = node;
                }}
                aria-label={`remove keyword ${keyword}`}
                onClick={() => remove(index)}
                onKeyDown={(event) => onChipKeyDown(event, index)}
                className="grid size-6 place-items-center rounded-pill hover:bg-primary active:bg-primary pointer-coarse:size-11"
              >
                <X size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <input
          ref={inputRef}
          id={id}
          value={draft}
          disabled={full}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onBlur={() => {
            commit();
            onBlur?.();
          }}
          aria-required
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          placeholder={value.length === 0 ? "type a keyword, press enter" : ""}
          className="min-w-32 flex-1 bg-transparent text-body-lg text-text outline-none placeholder:text-text-muted disabled:cursor-not-allowed lg:text-body"
        />
        <span className="ml-auto text-caption text-text-muted">
          {value.length}/{MAX_KEYWORDS}
        </span>
      </div>
      {error ? (
        <FieldError id={`${id}-error`}>{error}</FieldError>
      ) : (
        <FieldHelp id={`${id}-help`}>
          {full ? "max 20" : (notice ?? "add 1 to 20 keywords")}
        </FieldHelp>
      )}
    </div>
  );
}
