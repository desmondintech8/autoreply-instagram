import { ChatCircleDots, CursorClick } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import {
  DEFAULT_BUTTON_LABEL,
  FOLLOW_BUTTON_TEXT,
  type RuleFormValues,
} from "./form-values";

// See planning/02-design.md#scr-05-post-rule-editor

function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="grid size-7 shrink-0 place-items-center rounded-pill bg-nav text-caption font-bold text-text-on-navy"
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function Incoming({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex items-end gap-2">
      <Avatar name={name} />
      <div className="grid max-w-[85%] gap-1.5">{children}</div>
    </div>
  );
}

function Bubble({ text }: { text: string }) {
  return (
    <p
      dir="auto"
      className="whitespace-pre-wrap break-words rounded-lg rounded-bl-sm bg-surface-muted px-3 py-2 text-body text-text"
    >
      {text.trim() === "" ? (
        <span className="text-text-muted">empty message</span>
      ) : (
        text
      )}
    </p>
  );
}

function DmButton({ label }: { label: string }) {
  return (
    <span className="rounded-md border border-border-strong bg-surface px-3 py-2 text-center text-label font-semibold text-text">
      {label.trim() === "" ? DEFAULT_BUTTON_LABEL : label}
    </span>
  );
}

function Outgoing({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <span className="inline-flex items-center gap-1.5 rounded-lg rounded-br-sm bg-secondary px-3 py-2 text-body text-secondary-foreground">
        <CursorClick size={14} aria-hidden />
        {text}
      </span>
    </div>
  );
}

function Step({ children }: { children: ReactNode }) {
  return <p className="text-center text-caption text-text-muted">{children}</p>;
}

export function DmPreview({
  values,
  username,
}: {
  values: RuleFormValues;
  username: string | null;
}) {
  const name = username ?? "you";
  const keyword = values.keywords[0] ?? "keyword";
  const reply = values.publicReplyVariants.find((v) => v.trim() !== "");

  return (
    <section
      aria-label="DM preview"
      className="grid gap-4 rounded-md border border-border bg-surface p-4"
    >
      <h2 className="flex items-center gap-2 text-label text-text">
        <ChatCircleDots size={18} aria-hidden />
        what they'll see
      </h2>

      <div className="grid gap-2 rounded-md bg-bg p-3">
        <Step>on the post</Step>
        <p className="text-body text-text">
          <span className="font-semibold">commenter</span>{" "}
          {keyword.toUpperCase()}
        </p>
        {values.publicReplyEnabled && reply ? (
          <p className="pl-4 text-body text-text">
            <span className="font-semibold">{name}</span> {reply}
          </p>
        ) : null}
      </div>

      <div className="grid gap-3 rounded-md bg-bg p-3">
        <Step>in their DMs</Step>
        {values.followRequired ? (
          <>
            <Incoming name={name}>
              <Bubble text={values.gateText} />
              <DmButton label={FOLLOW_BUTTON_TEXT} />
            </Incoming>
            <Outgoing text={`taps ${FOLLOW_BUTTON_TEXT}`} />
            <Step>after the follow check passes</Step>
          </>
        ) : null}
        <Incoming name={name}>
          <Bubble text={values.dmText} />
          <DmButton label={values.buttonLabel} />
        </Incoming>
      </div>
    </section>
  );
}
