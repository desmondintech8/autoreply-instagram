import type { ReactNode } from "react";
import { MobileNav } from "@/components/nav/mobile-nav";
import { SideNav } from "@/components/nav/side-nav";
import { BannerSlot } from "@/components/shell/banner-slot";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { listUnread } from "@/lib/alerts/rows";
import { requireOwner } from "@/lib/auth/guard";

// See planning/02-design.md#45-navigation-decision (LAY-01 to LAY-05)

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireOwner();
  const unreadCount = (await listUnread()).length;

  return (
    <TooltipProvider>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-text"
      >
        skip to content
      </a>
      <SideNav unreadCount={unreadCount} />
      <div className="min-h-dvh bg-bg lg:pl-60">
        <MobileNav unreadCount={unreadCount} />
        <main
          id="content"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 lg:px-8"
        >
          <BannerSlot />
          {children}
        </main>
      </div>
      <Toaster />
    </TooltipProvider>
  );
}
