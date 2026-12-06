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

function Clicked({ clicked }: { clicked: boolean }) {
  return clicked ? (
    <span className="inline-flex items-center gap-1 text-caption text-text">
      <Check size={14} aria-hidden />
      clicked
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
            </span>
            {item.failureReason ? (
              <span className="text-caption text-text-muted">
                {item.failureReason}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      <Table containerClassName="hidden md:block">
        <TableCaption>events for this post, newest first</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>username</TableHead>
            <TableHead>comment</TableHead>
            <TableHead>time ({timezone})</TableHead>
            <TableHead>outcome</TableHead>
            <TableHead>reason</TableHead>
            <TableHead>clicked</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                <Username value={item.username} />
              </TableCell>
              <TableCell className="max-w-72">
                <Comment text={item.commentText} lines="line-clamp-1" />
              </TableCell>
              <TableCell>
                <When date={item.commentedAt} />
              </TableCell>
              <TableCell>
                <OutcomeBadge outcome={item.outcome} />
              </TableCell>
              <TableCell className="max-w-56 text-caption text-text-muted">
                {item.failureReason ?? ""}
              </TableCell>
              <TableCell>
                <Clicked clicked={item.clicked} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
