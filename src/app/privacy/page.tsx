import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getAccount } from "@/lib/db/queries/account";

// See planning/decisions.md#D-043

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "privacy policy" };

const UPDATED = "22 December 2026";

async function ownerHandle(): Promise<string | null> {
  try {
    return (await getAccount())?.username ?? null;
  } catch {
    return null;
  }
}

function Section({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="flex scroll-mt-8 flex-col gap-3">
      <h2 className="text-section-title text-text">{title}</h2>
      {children}
    </section>
  );
}

export default async function PrivacyPage() {
  const handle = await ownerHandle();
  const owner = handle ? (
    <a
      href={`https://www.instagram.com/${handle}`}
      className="font-semibold text-text underline underline-offset-2"
      target="_blank"
      rel="noreferrer"
    >
      @{handle}
    </a>
  ) : (
    "the owner of this site"
  );

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[680px] flex-col gap-8 px-4 py-12 text-body-lg text-text-muted xl:py-20">
      <header className="flex flex-col gap-2">
        <h1 className="text-page-title text-text">privacy policy</h1>
        <p className="text-caption">Last updated {UPDATED}</p>
      </header>

      <p>
        This site runs autoreply, a tool {owner} uses to answer Instagram
        comments with a direct message. This page explains what it keeps about
        you when you comment on {owner}&apos;s posts or reply to their messages.
      </p>

      <Section title="what is collected">
        <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>
            Your Instagram username and the account ID Instagram gives this app.
          </li>
          <li>
            The text of your comment, which post it was on, and when you posted
            it.
          </li>
          <li>
            Whether a message was sent to you, and whether you passed the follow
            check if the post asks you to follow first.
          </li>
          <li>
            When you open a link from the message. Only the time is kept, not
            your IP address or device.
          </li>
          <li>
            The raw notifications Instagram sends about comments and messages,
            kept for troubleshooting.
          </li>
        </ul>
      </Section>

      <Section title="why">
        <p>
          Only to send you the message you asked for and to show {owner} how
          their posts perform. Your data is not sold, not used for ads, and not
          shared with anyone except the services that run this site: Meta
          (Instagram), Vercel (hosting) and Supabase (database).
        </p>
      </Section>

      <Section title="how long it is kept">
        <p>
          Raw notifications from Instagram are deleted after 30 days. Comment
          and message records are kept until {owner} deletes them or you ask for
          them to be deleted.
        </p>
      </Section>

      <Section id="delete" title="deleting your data">
        <p>
          Send {owner} a direct message on Instagram saying &quot;delete my
          data&quot;. Everything linked to your Instagram account is removed
          within 30 days, and you will get a reply when it is done.
        </p>
        <p>
          You can also stop all messages from this tool at any time by not
          tapping its buttons, or by blocking or restricting the account.
        </p>
      </Section>

      <Section title="contact">
        <p>
          Questions about this policy: send {owner} a direct message on
          Instagram.
        </p>
      </Section>
    </main>
  );
}
