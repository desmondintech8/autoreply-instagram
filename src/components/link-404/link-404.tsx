import { LinkBreak } from "@phosphor-icons/react/dist/ssr";
import { Card } from "@/components/ui/card";

// See planning/02-design.md#SCR-12 and CP-90, CP-91
export function Link404() {
  return (
    <div className="min-h-dvh bg-bg">
      <header className="flex h-14 items-center bg-primary px-4">
        <span
          aria-hidden="true"
          className="size-8 rounded-md bg-primary-foreground"
        />
      </header>
      <main className="mx-auto mt-12 w-full max-w-[400px] px-4 lg:mt-20">
        <Card className="flex flex-col items-center gap-4 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-highlight text-primary-foreground">
            <LinkBreak size={32} aria-hidden="true" />
          </span>
          <h1 className="text-page-title text-text">
            this link took a wrong turn
          </h1>
          <p className="text-body text-text-muted">
            it may be mistyped or no longer active. check the DM for the right
            link.
          </p>
        </Card>
      </main>
    </div>
  );
}
