"use client";

import type { Icon } from "@phosphor-icons/react";
import { Bell, FilmReel, GearSix, House } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// See planning/02-design.md#62-component-table (C-27, C-28) and IC-01 to IC-04

type NavItem = { href: string; label: string; icon: Icon; badge?: boolean };

const items: NavItem[] = [
  { href: "/", label: "home", icon: House },
  { href: "/posts", label: "posts", icon: FilmReel },
  { href: "/alerts", label: "alerts", icon: Bell, badge: true },
  { href: "/settings", label: "settings", icon: GearSix },
];

function isCurrent(pathname: string, href: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function NavList({ unreadCount }: { unreadCount: number }) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-col gap-1">
      {items.map(({ href, label, icon: ItemIcon, badge }) => {
        const current = isCurrent(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "relative flex h-11 items-center gap-3 rounded-md px-3 text-label text-text-on-navy hover:bg-nav-hover",
                current && "bg-nav-hover text-highlight",
              )}
            >
              {current ? (
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 w-[3px] rounded-r-sm bg-highlight"
                />
              ) : null}
              <ItemIcon
                size={20}
                weight={current ? "fill" : "regular"}
                aria-hidden
              />
              <span className="flex-1">{label}</span>
              {badge && unreadCount > 0 ? (
                <span className="rounded-pill bg-highlight px-2 text-caption font-bold text-primary-foreground">
                  {unreadCount}
                  <span className="sr-only"> unread</span>
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
