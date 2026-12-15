import { Check, Minus } from "@phosphor-icons/react/ssr";
import { formatAbsolute, formatRelative } from "@/components/settings/format";
import { OutcomeBadge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { PostEvent } from "@/lib/db/queries/post-events";
import { RetryButton } from "./retry-button";

// See planning/02-design.md#scr-06-post-detail-event-list

function Username({ value }: { value: string | null }) {
  return (
    <span className="text-label text-text">
      {value ? `@${value}` : "unknown"}
    </span>
  );
}

function Comment({ text, lines }: { text: string | null; lines: string }) {
  return (
    <span dir="auto" className={`${lines} break-words text-text`}>
      {text && text !== "" ? text : "no text"}
    </span>
  );
}

function When({ date }: { date: Date }) {
  return (
    <time
      dateTime={date.toISOString()}
      title={formatAbsolute(date)}
      className="text-caption text-text-muted"
    >
      {formatRelative(date)}
    </time>
  );
}

const REASONS: Record<string, string> = {
  follow_status_unavailable: "couldn't check follow status",
  stuck_processing: "got stuck, marked failed",
  rule_inactive: "rule was paused",
  rule_missing: "rule was deleted",
  meta_error: "instagram returned an error",
  internal_error: "something went wrong on our side",
  rate_limit: "rate limit reached",
  rate_limited: "rate limit reached",
};

export function friendlyReason(reason: string | null): string {
  if (!reason) return "";
  return REASONS[reason] ?? reason.replaceAll("_", " ").toLowerCase();
}

function Reason({
  reason,
  metaError,
}: {
  reason: string | null;
  metaError: string | null;
}) {
  if (!reason) return null;
  return (
    <span className="grid gap-0.5 text-caption text-text-muted">
      <span className="break-words">{friendlyReason(reason)}</span>
      {metaError ? (
        <span dir="auto" className="break-words italic">
          meta said: {metaError}
        </span>
      ) : null}
    </span>
  );
}

function ReplyStatus({ status }: { status: string | null }) {
  if (!status) return <span className="text-caption text-text-muted">off</span>;
  if (status === "sent")
    return <span className="text-caption text-text">replied</span>;
  if (status.startsWith("skipped"))
    return <span className="text-caption text-text-muted">off</span>;
  return <span className="text-caption text-text">reply failed</span>;
}

function Clicked({ clicked, at }: { clicked: boolean; at?: Date | null }) {
  return clicked ? (
    <span className="inline-flex items-center gap-1 text-caption text-text">
      <Check size={14} aria-hidden />
      clicked
      {at ? (
        <>
          {" "}
          <When date={at} />
        </>
      ) : null}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-caption text-text-muted">
      <Minus size={14} aria-hidden />
      no click
    </span>
  );
}

export function EventList({
  items,
  timezone,
}: {
  items: PostEvent[];
  timezone: string;
}) {
  return (
    <>
      <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-surface md:hidden">
        {items.map((item) => (
          <li key={item.id} className="grid gap-1 px-4 py-3">
            <span className="flex items-center justify-between gap-2">
              <Username value={item.username} />
              <When date={item.commentedAt} />
            </span>
            <Comment text={item.commentText} lines="line-clamp-2" />
            <span className="flex flex-wrap items-center gap-2">
              <OutcomeBadge outcome={item.outcome} />
              <Clicked clicked={item.clicked} />
              {item.retriable ? (
                <RetryButton eventId={item.id} username={item.username} />
              ) : null}
            </span>
            <Reason reason={item.failureReason} metaError={item.metaError} />
          </li>
        ))}
      </ul>
      <Table
        containerClassName="hidden md:block"
        className="[&_td]:px-2 [&_th]:px-2"
      >
        <TableCaption>events for this post, newest first</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>user</TableHead>
            <TableHead>comment</TableHead>
            <TableHead title={`time in ${timezone}`}>time</TableHead>
            <TableHead>outcome</TableHead>
            <TableHead>reason</TableHead>
            <TableHead>clicked</TableHead>
            <TableHead>reply</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                <Username value={item.username} />
              </TableCell>
              <TableCell className="max-w-40 truncate lg:max-w-56">
                <Comment text={item.commentText} lines="line-clamp-1" />
              </TableCell>
              <TableCell>
                <When date={item.commentedAt} />
              </TableCell>
              <TableCell>
                <span className="flex flex-wrap items-center gap-2">
                  <OutcomeBadge outcome={item.outcome} />
                  {item.retriable ? (
                    <RetryButton eventId={item.id} username={item.username} />
                  ) : null}
                </span>
              </TableCell>
              <TableCell className="min-w-36 max-w-60 whitespace-normal">
                <Reason
                  reason={item.failureReason}
                  metaError={item.metaError}
                />
              </TableCell>
              <TableCell>
                <Clicked clicked={item.clicked} at={item.firstClickAt} />
              </TableCell>
              <TableCell>
                <ReplyStatus status={item.publicReplyStatus} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
