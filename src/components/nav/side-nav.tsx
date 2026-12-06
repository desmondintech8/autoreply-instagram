import { NavList } from "./nav-list";
import { SignOutForm } from "./sign-out-form";

// See planning/02-design.md#62-component-table (C-27)

export function SideNav({ unreadCount }: { unreadCount: number }) {
  return (
    <aside className="on-navy fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-nav lg:flex">
      <div className="flex h-16 items-center gap-3 px-4">
        <span
          aria-hidden
          className="grid size-8 place-items-center rounded-md bg-highlight text-card-title font-bold text-primary-foreground"
        >
          a
        </span>
        <span className="text-card-title font-bold text-text-on-navy">
          autoreply
        </span>
      </div>
      <nav aria-label="main" className="flex-1 px-3 py-2">
        <NavList unreadCount={unreadCount} />
      </nav>
      <div className="px-3 pb-4">
        <SignOutForm />
      </div>
    </aside>
  );
}
