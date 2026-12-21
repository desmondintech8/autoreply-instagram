"use client";

import {
  ArrowSquareOut,
  CaretLeft,
  Pause,
  Play,
  Trash,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  deleteRuleAction,
  saveRuleAction,
  setRuleActiveAction,
} from "@/app/(dashboard)/posts/[mediaId]/edit/actions";
import {
  deleteDraftAction,
  saveDraftAction,
} from "@/components/drafts/actions";
import {
  attachPhraseError,
  MAX_ATTACH_PHRASE_LENGTH,
  resolveAttachPhrase,
} from "@/components/drafts/attach-phrase";
import { DraftCaptionCheck } from "@/components/drafts/draft-caption-check";
import { PostThumbnail } from "@/components/posts/post-thumbnail";
import { PageHeader } from "@/components/shell/page-header";
import { Banner, BannerLead } from "@/components/ui/alert";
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
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/sonner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { MAX_REGEX_LENGTH, type MatchMode } from "@/lib/rules/types";
import { validateRule } from "@/lib/rules/validate";
import { DmPreview } from "./dm-preview";
import {
  FOLLOW_BUTTON_TEXT,
  limitErrors,
  MAX_MESSAGE_LENGTH,
  NOT_FOLLOWING_TEXT,
  type RuleFormValues,
  toRuleInput,
} from "./form-values";
import { KeywordChipInput } from "./keyword-chip-input";
import { MatchPreview } from "./match-preview";
import { ReplyVariants } from "./reply-variants";
import { RuleStarter, type StarterSource } from "./rule-starter";
import { TestBox } from "./test-box";

// See planning/02-design.md#scr-05-post-rule-editor and planning/decisions.md#D-045

export type EditorPost = {
  mediaId: string;
  caption: string | null;
  mediaType: string | null;
  thumbnailUrl: string | null;
  permalink: string | null;
  label: string;
};

export type EditorDraft = {
  id: number | null;
  attachPhrase: string;
};

const MODE_HELP: Record<MatchMode, string> = {
  contains: "matches if the comment includes the keyword anywhere",
  whole_word: "matches the keyword as its own word, so balloon skips balloons",
  exact: "matches only when the whole comment is the keyword",
  regex: "matches a pattern, run on a linear-time engine",
};

const MODE_LABEL: Record<MatchMode, string> = {
  contains: "contains",
  whole_word: "whole word",
  exact: "exact",
  regex: "regex",
};

const FIELD_LABEL: Record<string, string> = {
  keywords: "keywords",
  matchMode: "match mode",
  dmText: "DM text",
  resourceUrl: "resource URL",
  buttonLabel: "button label",
  gateText: "gate text",
  publicReplyVariants: "public replies",
  attachPhrase: "caption phrase",
};

function fieldOf(key: string): string {
  return key.split(".")[0] ?? key;
}

function SwitchRow({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <Label htmlFor={id} className="flex-1 py-2">
        {label}
      </Label>
      <span className="text-caption text-text-muted">
        {checked ? "on" : "off"}
      </span>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function Counter({ length, max }: { length: number; max: number }) {
  const over = length - max;
  return (
    <span
      className={
        over > 0 ? "text-caption text-danger" : "text-caption text-text-muted"
      }
    >
      {over > 0 ? `${over} over` : `${length}/${max}`}
    </span>
  );
}

function PostPreview({ post }: { post: EditorPost }) {
  return (
    <div className="flex items-start gap-3">
      <PostThumbnail
        url={post.thumbnailUrl}
        alt={post.label}
        mediaType={post.mediaType}
        size="lg"
      />
      <div className="grid min-w-0 gap-2">
        <p className="line-clamp-4 text-body text-text">
          {post.caption?.trim() || "no caption"}
        </p>
        {post.permalink ? (
          <a
            href={post.permalink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-label text-text underline underline-offset-2"
          >
            open on instagram
            <ArrowSquareOut size={16} aria-hidden />
          </a>
        ) : null}
      </div>
    </div>
  );
}

export function RuleEditor({
  post,
  draft,
  initial,
  ruleExists,
  username = null,
  sources = [],
}: {
  post?: EditorPost;
  draft?: EditorDraft;
  initial: RuleFormValues;
  ruleExists: boolean;
  username?: string | null;
  sources?: StarterSource[];
}) {
  const router = useRouter();
  const uid = useId();
  const fid = (name: string) => `field-${name}`;
  const [values, setValues] = useState<RuleFormValues>(
    initial.matchMode === "regex" ? { ...initial, keywords: [] } : initial,
  );
  const [regexText, setRegexText] = useState(
    initial.matchMode === "regex" ? (initial.keywords[0] ?? "") : "",
  );
  const [testComment, setTestComment] = useState("");
  const [attachPhrase, setAttachPhrase] = useState(draft?.attachPhrase ?? "");
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [conflict, setConflict] = useState(false);
  const [pending, startTransition] = useTransition();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [discardTarget, setDiscardTarget] = useState<string | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const savedRef = useRef(false);
  const baseline = useRef(
    JSON.stringify({ values, regex: regexText, attachPhrase }),
  );

  const regex = values.matchMode === "regex";
  const effectiveKeywords = useMemo(
    () =>
      regex
        ? regexText.trim() === ""
          ? []
          : [regexText.trim()]
        : values.keywords,
    [regex, regexText, values.keywords],
  );
  const effective: RuleFormValues = useMemo(
    () => ({ ...values, keywords: effectiveKeywords }),
    [values, effectiveKeywords],
  );

  const clientErrors = useMemo((): Record<string, string> => {
    const checked = validateRule(toRuleInput(effective));
    const phraseError = draft
      ? attachPhraseError(attachPhrase, effective.matchMode)
      : null;
    return {
      ...(checked.ok ? {} : checked.errors),
      ...limitErrors(effective),
      ...(phraseError ? { attachPhrase: phraseError } : {}),
    };
  }, [effective, draft, attachPhrase]);

  const dirty =
    JSON.stringify({ values, regex: regexText, attachPhrase }) !==
      baseline.current && !savedRef.current;

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function change(patch: Partial<RuleFormValues>) {
    setValues((current) => ({ ...current, ...patch }));
    setServerErrors({});
    setConflict(false);
  }

  function applySource(source: StarterSource) {
    const next = { ...source.values, active: true };
    if (next.matchMode === "regex") {
      setRegexText(next.keywords[0] ?? "");
      setValues({ ...next, keywords: [] });
    } else {
      setRegexText("");
      setValues(next);
    }
    setServerErrors({});
    toast.success(`copied from ${source.label}`);
  }

  function touch(name: string) {
    setTouched((current) => new Set(current).add(name));
  }

  const allErrors = { ...clientErrors, ...serverErrors };
  const visible: Record<string, string> = {};
  for (const [key, message] of Object.entries(allErrors)) {
    const name = fieldOf(key);
    if (key === "form") continue;
    if (submitted || touched.has(name) || key in serverErrors) {
      if (!(key in visible)) visible[key] = message;
    }
  }
  const errorFor = (name: string) =>
    Object.entries(visible).find(([key]) => fieldOf(key) === name)?.[1];
  const variantErrors: Record<number, string> = {};
  for (const [key, message] of Object.entries(visible)) {
    const [name, index] = key.split(".");
    if (name === "publicReplyVariants" && index !== undefined) {
      variantErrors[Number(index)] = message;
    }
  }
  const summary = Object.entries(visible).map(([key, message]) => ({
    name: fieldOf(key),
    message,
  }));
  const formError = serverErrors.form;

  function leave(href: string) {
    if (dirty) setDiscardTarget(href);
    else router.push(href);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(clientErrors).length > 0) {
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    if (draft) {
      startTransition(async () => {
        const result = await saveDraftAction(draft.id, effective, attachPhrase);
        if (result.ok) {
          savedRef.current = true;
          toast.success("draft saved");
          router.push("/posts");
          return;
        }
        setServerErrors(result.errors);
        requestAnimationFrame(() => summaryRef.current?.focus());
      });
      return;
    }
    if (!post) return;
    startTransition(async () => {
      const result = await saveRuleAction(
        post.mediaId,
        ruleExists ? "update" : "create",
        effective,
      );
      if (result.ok) {
        savedRef.current = true;
        toast.success("rule saved");
        router.push("/posts");
        return;
      }
      setServerErrors(result.errors);
      setConflict(result.conflict === true);
      requestAnimationFrame(() => summaryRef.current?.focus());
    });
  }

  function togglePaused() {
    if (!post) return;
    const next = !values.active;
    startTransition(async () => {
      const result = await setRuleActiveAction(post.mediaId, next);
      if (result.ok) {
        const base = JSON.parse(baseline.current);
        baseline.current = JSON.stringify({
          ...base,
          values: { ...base.values, active: next },
        });
        setValues((current) => ({ ...current, active: next }));
        toast.success(next ? "rule is live" : "rule paused");
      } else {
        toast.error(result.message);
      }
    });
  }

  function confirmDelete() {
    startTransition(async () => {
      const result = draft
        ? draft.id === null
          ? { ok: false as const, message: "this draft isn't saved yet." }
          : await deleteDraftAction(draft.id)
        : post
          ? await deleteRuleAction(post.mediaId)
          : { ok: false as const, message: "nothing to delete." };
      setDeleteOpen(false);
      if (result.ok) {
        savedRef.current = true;
        toast.success(
          draft
            ? "draft deleted"
            : "rule deleted. past events stay in the log.",
        );
        router.push("/posts");
      } else {
        toast.error(result.message);
      }
    });
  }

  const keywordsError = errorFor("keywords");
  const testBox = (
    <TestBox
      comment={testComment}
      onCommentChange={setTestComment}
      matchMode={values.matchMode}
      keywords={effectiveKeywords}
      patternError={clientErrors["keywords.0"]}
    />
  );
  const preview = (
    <MatchPreview
      matchMode={values.matchMode}
      keywords={effectiveKeywords}
      testText={testComment}
      patternError={clientErrors["keywords.0"]}
    />
  );
  const describedBy = (name: string, help?: boolean) =>
    errorFor(name)
      ? `${fid(name)}-error`
      : help
        ? `${fid(name)}-help`
        : undefined;

  return (
    <>
      <Link
        href="/posts"
        onClick={(event) => {
          if (dirty) {
            event.preventDefault();
            setDiscardTarget("/posts");
          }
        }}
        className="inline-flex w-fit items-center gap-1 text-label text-text underline underline-offset-2"
      >
        <CaretLeft size={16} aria-hidden />
        back to posts
      </Link>
      <PageHeader
        title={
          draft
            ? ruleExists
              ? "edit draft rule"
              : "new draft rule"
            : ruleExists
              ? "edit rule"
              : "new rule"
        }
        actions={
          ruleExists ? (
            <div className="flex items-center gap-2">
              {draft ? null : (
                <Button
                  variant="ghost"
                  onClick={togglePaused}
                  disabled={pending}
                >
                  {values.active ? (
                    <Pause size={20} aria-hidden />
                  ) : (
                    <Play size={20} aria-hidden />
                  )}
                  {values.active ? "pause" : "resume"}
                </Button>
              )}
              <Button
                variant="ghost-destructive"
                onClick={() => setDeleteOpen(true)}
                disabled={pending}
              >
                <Trash size={20} aria-hidden />
                {draft ? "delete draft" : "delete rule"}
              </Button>
            </div>
          ) : null
        }
      />
      <form
        onSubmit={onSubmit}
        noValidate
        aria-busy={pending || undefined}
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start"
      >
        <fieldset disabled={pending} className="grid min-w-0 max-w-180 gap-6">
          {summary.length > 0 || formError ? (
            <div ref={summaryRef} tabIndex={-1} className="outline-none">
              <Banner tone="danger">
                {formError ? (
                  <p>
                    <BannerLead>
                      {formError}
                      {conflict ? " " : ""}
                    </BannerLead>
                    {conflict && post ? (
                      <a
                        href={`/posts/${encodeURIComponent(post.mediaId)}/edit`}
                        className="font-semibold underline underline-offset-2"
                      >
                        open the rule
                      </a>
                    ) : null}
                  </p>
                ) : (
                  <BannerLead>fix these before saving</BannerLead>
                )}
                {summary.length > 0 ? (
                  <ul className="mt-1 grid gap-1">
                    {summary.map((item) => (
                      <li key={`${item.name}-${item.message}`}>
                        <a
                          href={`#${fid(item.name)}`}
                          className="underline underline-offset-2"
                        >
                          {FIELD_LABEL[item.name] ?? item.name}: {item.message}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </Banner>
            </div>
          ) : null}

          {post ? (
            <div className="lg:hidden">
              <PostPreview post={post} />
            </div>
          ) : null}

          {ruleExists ? null : (
            <RuleStarter sources={sources} onPick={applySource} />
          )}

          {draft ? (
            <>
              <Field
                id={fid("attachPhrase")}
                label="caption phrase"
                required={values.matchMode === "regex"}
                error={errorFor("attachPhrase")}
                help="put this in your next post's caption. the first comment on that post attaches this draft to it. leave empty to use the first keyword."
              >
                <Input
                  id={fid("attachPhrase")}
                  value={attachPhrase}
                  maxLength={MAX_ATTACH_PHRASE_LENGTH + 20}
                  placeholder={resolveAttachPhrase("", effectiveKeywords)}
                  aria-invalid={errorFor("attachPhrase") ? true : undefined}
                  aria-describedby={describedBy("attachPhrase", true)}
                  onChange={(event) => {
                    setAttachPhrase(event.target.value);
                    setServerErrors({});
                  }}
                  onBlur={() => touch("attachPhrase")}
                />
              </Field>
              <div className="lg:hidden">
                <DraftCaptionCheck
                  phrase={resolveAttachPhrase(attachPhrase, effectiveKeywords)}
                />
              </div>
            </>
          ) : null}

          <SwitchRow
            id={`${uid}-active`}
            label={draft ? "draft is active" : "rule is active"}
            checked={values.active}
            onChange={(active) => change({ active })}
          />

          {regex ? null : (
            <Field
              id={fid("keywords")}
              label="keywords"
              required
              error={undefined}
            >
              <KeywordChipInput
                id={fid("keywords")}
                value={values.keywords}
                onChange={(keywords) => change({ keywords })}
                onBlur={() => touch("keywords")}
                error={keywordsError}
              />
            </Field>
          )}
          {regex ? null : preview}

          <Field
            id={fid("matchMode")}
            label="match mode"
            help={MODE_HELP[values.matchMode]}
          >
            <Select
              value={values.matchMode}
              onValueChange={(matchMode) =>
                change({ matchMode: matchMode as MatchMode })
              }
            >
              <SelectTrigger
                id={fid("matchMode")}
                aria-describedby={`${fid("matchMode")}-help`}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(MODE_LABEL) as MatchMode[]).map((mode) => (
                  <SelectItem key={mode} value={mode}>
                    {MODE_LABEL[mode]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          {regex ? (
            <Field
              id={fid("keywords")}
              label="regex"
              required
              error={keywordsError}
              help="case-insensitive, no lookaheads or backreferences"
            >
              <div className="grid gap-1">
                <Input
                  id={fid("keywords")}
                  mono
                  aria-required
                  value={regexText}
                  maxLength={MAX_REGEX_LENGTH + 50}
                  aria-invalid={keywordsError ? true : undefined}
                  aria-describedby={describedBy("keywords", true)}
                  onChange={(event) => {
                    setRegexText(event.target.value);
                    setServerErrors({});
                  }}
                  onBlur={() => touch("keywords")}
                />
                <div className="text-right">
                  <Counter length={regexText.length} max={MAX_REGEX_LENGTH} />
                </div>
              </div>
            </Field>
          ) : null}
          {regex ? preview : null}

          <div className="lg:hidden">{testBox}</div>

          <Field
            id={fid("dmText")}
            label="DM text"
            required
            error={errorFor("dmText")}
          >
            <Textarea
              id={fid("dmText")}
              aria-required
              value={values.dmText}
              aria-invalid={errorFor("dmText") ? true : undefined}
              aria-describedby={describedBy("dmText")}
              onChange={(event) => change({ dmText: event.target.value })}
              onBlur={() => touch("dmText")}
            />
            <div className="text-right">
              <Counter length={values.dmText.length} max={MAX_MESSAGE_LENGTH} />
            </div>
          </Field>

          <Field
            id={fid("resourceUrl")}
            label="resource URL"
            required
            error={errorFor("resourceUrl")}
            help="where the button sends people. clicks are tracked."
          >
            <Input
              id={fid("resourceUrl")}
              aria-required
              type="url"
              mono
              inputMode="url"
              value={values.resourceUrl}
              aria-invalid={errorFor("resourceUrl") ? true : undefined}
              aria-describedby={describedBy("resourceUrl", true)}
              onChange={(event) => change({ resourceUrl: event.target.value })}
              onBlur={() => touch("resourceUrl")}
            />
          </Field>

          <Field
            id={fid("buttonLabel")}
            label="button label"
            required
            error={errorFor("buttonLabel")}
            help="up to 20 characters"
          >
            <Input
              id={fid("buttonLabel")}
              aria-required
              value={values.buttonLabel}
              aria-invalid={errorFor("buttonLabel") ? true : undefined}
              aria-describedby={describedBy("buttonLabel", true)}
              onChange={(event) => change({ buttonLabel: event.target.value })}
              onBlur={() => touch("buttonLabel")}
            />
          </Field>

          <div className="grid gap-4">
            <SwitchRow
              id={`${uid}-follow`}
              label="follow required"
              checked={values.followRequired}
              onChange={(followRequired) => change({ followRequired })}
            />
            {values.followRequired ? (
              <>
                <Field
                  id={fid("gateText")}
                  aria-required
                  label="gate text"
                  required
                  error={errorFor("gateText")}
                >
                  <Textarea
                    id={fid("gateText")}
                    aria-required
                    value={values.gateText}
                    aria-invalid={errorFor("gateText") ? true : undefined}
                    aria-describedby={describedBy("gateText")}
                    onChange={(event) =>
                      change({ gateText: event.target.value })
                    }
                    onBlur={() => touch("gateText")}
                  />
                  <div className="text-right">
                    <Counter
                      length={values.gateText.length}
                      max={MAX_MESSAGE_LENGTH}
                    />
                  </div>
                </Field>
                <div className="grid gap-1 rounded-md bg-surface-muted p-3 text-caption text-text-muted">
                  <p>
                    button text:{" "}
                    <span className="text-text">{FOLLOW_BUTTON_TEXT}</span>
                  </p>
                  <p>
                    if they haven't followed yet:{" "}
                    <span className="text-text">{NOT_FOLLOWING_TEXT}</span>
                  </p>
                </div>
              </>
            ) : null}
          </div>

          <div className="grid gap-4">
            <SwitchRow
              id={`${uid}-reply`}
              label="public reply"
              checked={values.publicReplyEnabled}
              onChange={(publicReplyEnabled) => change({ publicReplyEnabled })}
            />
            {values.publicReplyEnabled ? (
              <ReplyVariants
                id={fid("publicReplyVariants")}
                value={values.publicReplyVariants}
                onChange={(publicReplyVariants) =>
                  change({ publicReplyVariants })
                }
                errors={variantErrors}
                groupError={visible.publicReplyVariants}
              />
            ) : null}
          </div>

          <div className="lg:hidden">
            <DmPreview values={values} username={username} />
          </div>

          <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-end gap-2 border-t border-border bg-bg px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:mx-0 lg:px-0">
            <Button variant="ghost" onClick={() => leave("/posts")}>
              cancel
            </Button>
            <Button type="submit" loading={pending} loadingLabel="saving">
              {draft ? "save draft" : "save rule"}
            </Button>
          </div>
        </fieldset>

        <aside className="hidden gap-6 lg:sticky lg:top-6 lg:grid">
          {post ? (
            <PostPreview post={post} />
          ) : (
            <DraftCaptionCheck
              phrase={resolveAttachPhrase(attachPhrase, effectiveKeywords)}
            />
          )}
          <DmPreview values={values} username={username} />
          {testBox}
        </aside>
      </form>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogTitle>
            {draft ? "delete this draft?" : "delete this rule?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {draft
              ? "it won't attach to any post."
              : "new comments on this post won't get DMs. past events stay, marked rule deleted."}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel autoFocus>keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={(event) => {
                event.preventDefault();
                confirmDelete();
              }}
            >
              {draft ? "delete draft" : "delete rule"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={discardTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDiscardTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>discard changes?</AlertDialogTitle>
          <AlertDialogDescription>
            you've got unsaved edits on this rule.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel autoFocus>keep editing</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const target = discardTarget;
                savedRef.current = true;
                setDiscardTarget(null);
                if (target) router.push(target);
              }}
            >
              discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
