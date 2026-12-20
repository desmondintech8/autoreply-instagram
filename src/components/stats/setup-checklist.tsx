import { CheckCircle, Circle } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

// See planning/01-prd.md#f-014-self-host-readiness

export type SetupState = {
  connected: boolean;
  webhookSeen: boolean;
  hasRule: boolean;
  commented: boolean;
  delivered: boolean;
};

type Step = {
  key: keyof SetupState | "env";
  title: string;
  hint: string;
  href?: string;
  cta?: string;
};

const STEPS: Step[] = [
  {
    key: "env",
    title: "meta app and env vars",
    hint: "your meta app secret and verify token are set, or this page wouldn't load.",
  },
  {
    key: "connected",
    title: "connect instagram",
    hint: "paste the long-lived token from your meta app.",
    href: "/settings",
    cta: "open settings",
  },
  {
    key: "webhookSeen",
    title: "webhook verified",
    hint: "add the callback URL and verify token in your meta app's webhooks. this ticks when the first event arrives.",
    href: "/settings#webhook",
    cta: "see webhook setup",
  },
  {
    key: "hasRule",
    title: "first rule",
    hint: "pick a reel and give it a keyword.",
    href: "/posts",
    cta: "go to posts",
  },
  {
    key: "commented",
    title: "first matched comment",
    hint: "from a second account, comment the keyword on that reel.",
  },
  {
    key: "delivered",
    title: "first DM delivered",
    hint: "check the second account's DMs. if it failed, the post's event list says why.",
  },
];

export function setupDone(state: SetupState): boolean {
  return Object.values(state).every(Boolean);
}

export function SetupChecklist({ state }: { state: SetupState }) {
  if (setupDone(state)) return null;
  const isDone = (key: Step["key"]) => key === "env" || state[key];
  const doneCount = STEPS.filter((step) => isDone(step.key)).length;
  const nextKey = STEPS.find((step) => !isDone(step.key))?.key;

  return (
    <Card>
      <CardHeader>
        <CardTitle>get set up</CardTitle>
        <span className="text-caption text-text-muted tabular-nums">
          {doneCount} of {STEPS.length} done
        </span>
      </CardHeader>
      <ol className="grid gap-1">
        {STEPS.map((step) => {
          const done = isDone(step.key);
          const current = step.key === nextKey;
          return (
            <li
              key={step.key}
              className={
                current
                  ? "flex items-start gap-3 rounded-md bg-surface-muted p-3"
                  : "flex items-start gap-3 p-3"
              }
            >
              {done ? (
                <CheckCircle
                  size={22}
                  weight="fill"
                  aria-label="done"
                  className="shrink-0 text-success"
                />
              ) : (
                <Circle
                  size={22}
                  aria-label="to do"
                  className="shrink-0 text-text-muted"
                />
              )}
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span
                  className={
                    done
                      ? "text-body text-text-muted line-through"
                      : "text-body font-semibold text-text"
                  }
                >
                  {step.title}
                </span>
                {done ? null : (
                  <span className="text-caption text-text-muted">
                    {step.hint}
                  </span>
                )}
              </span>
              {current && step.href ? (
                <Link
                  href={step.href}
                  className="shrink-0 text-label text-text underline underline-offset-4"
                >
                  {step.cta}
                </Link>
              ) : null}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
