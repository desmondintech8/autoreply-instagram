import { ArrowSquareOut, ChatCircleDots } from "@phosphor-icons/react/ssr";
import { Banner, BannerLead, BannerLink } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { getSetupErrors } from "@/lib/env";
import { redirectIfSignedIn } from "./actions";
import { SignInForm } from "./sign-in-form";

// See planning/02-design.md#scr-01-sign-in and #scr-02-sign-in-setup-error-state-of-scr-01

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  await redirectIfSignedIn();
  const errors = getSetupErrors();

  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-col items-center gap-4 text-center">
        <div
          aria-hidden
          className="flex size-16 items-center justify-center rounded-md bg-nav text-primary"
        >
          <ChatCircleDots size={36} weight="fill" />
        </div>
        <h1 className="text-display text-text lg:text-[56px]">autoreply</h1>
        <p className="text-display-sub text-text-muted">
          your reel comments, answered in DMs
        </p>
      </header>

      {errors.length > 0 ? (
        <Banner tone="danger">
          <p>
            <BannerLead>sign-in is off: </BannerLead>
            {errors.map((e, i) => (
              <span key={e.name}>
                {i > 0 ? ", " : ""}
                <code className="font-mono">{e.name}</code> is {e.problem}
              </span>
            ))}
            . set {errors.length > 1 ? "them" : "it"} in your env vars and
            redeploy.
          </p>
          <ul className="mt-3 list-disc pl-5">
            {errors.map((e) => (
              <li key={e.name}>
                <code className="font-mono">{e.name}</code> ({e.problem})
              </li>
            ))}
          </ul>
          <p className="mt-3">
            <BannerLink
              href="https://vercel.com/docs/environment-variables"
              target="_blank"
              rel="noreferrer"
            >
              how to set env vars
              <ArrowSquareOut size={16} aria-hidden className="ml-1 inline" />
            </BannerLink>
          </p>
        </Banner>
      ) : (
        <Card>
          <SignInForm />
        </Card>
      )}
    </div>
  );
}
