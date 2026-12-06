"use client";

import { CaretLeft, List } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { NavList } from "./nav-list";
import { SignOutForm } from "./sign-out-form";

// See planning/02-design.md#45-navigation-decision (LAY-03, LAY-05) and C-28

const TITLES: Record<string, string> = {
  "": "home",
  posts: "posts",
  alerts: "alerts",
  settings: "settings",
};

function pageInfo(pathname: string) {
  const parts = pathname.split("/").filter(Boolean);
  const nested = parts[0] === "posts" && parts.length > 1;
  const title = nested
    ? parts[2] === "edit"
      ? "rule"
      : "post"
    : (TITLES[parts[0] ?? ""] ?? "autoreply");
  const backHref = nested ? `/${parts.slice(0, -1).join("/")}` : null;
  return { title, backHref };
}

export function MobileNav({ unreadCount }: { unreadCount: number }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // biome-ignore lint/correctness/useExhaustiveDependencies: See planning/02-design.md#LAY-05
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const { title, backHref } = pageInfo(pathname);

  const label =
    unreadCount > 0
      ? `open menu, ${unreadCount} unread ${unreadCount === 1 ? "alert" : "alerts"}`
      : "open menu";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <header className="on-navy sticky top-0 z-30 flex h-[calc(56px+env(safe-area-inset-top))] items-center gap-2 bg-nav px-2 pt-[env(safe-area-inset-top)] lg:hidden">
        {backHref ? (
          <Link
            href={backHref}
            aria-label="back"
            className="inline-flex size-11 items-center justify-center rounded-md text-text-on-navy hover:bg-nav-hover"
          >
            <CaretLeft size={24} aria-hidden />
          </Link>
        ) : (
          <SheetTrigger
            aria-label={label}
            aria-expanded={open}
            className="relative inline-flex size-11 items-center justify-center rounded-md text-text-on-navy hover:bg-nav-hover"
          >
            <List size={24} aria-hidden />
            {unreadCount > 0 ? (
              <span
                aria-hidden
                className="absolute top-2 right-2 size-2.5 rounded-pill bg-highlight"
              />
            ) : null}
          </SheetTrigger>
        )}
        <span className="text-page-title text-text-on-navy">{title}</span>
      </header>
      <SheetContent side="left">
        <SheetTitle className="px-4 pt-4 pb-2 text-card-title font-bold text-text-on-navy">
          autoreply
        </SheetTitle>
        <SheetDescription className="sr-only">
          navigate the dashboard
        </SheetDescription>
        <nav aria-label="main" className="flex-1 px-3 py-2">
          <NavList unreadCount={unreadCount} />
        </nav>
        <div className="px-3 pb-4">
          <SignOutForm />
        </div>
      </SheetContent>
    </Sheet>
  );
}
