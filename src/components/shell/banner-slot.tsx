import type { ReactNode } from "react";

// See planning/02-design.md#62-component-table (C-20)

export function BannerSlot({ children }: { children?: ReactNode }) {
  return <div className="flex flex-col gap-3 empty:hidden">{children}</div>;
}
