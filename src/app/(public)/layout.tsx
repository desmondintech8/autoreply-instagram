import type { ReactNode } from "react";

// See planning/02-design.md#scr-01-sign-in

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[400px] flex-col px-4 pt-12 pb-12 xl:pt-20">
      {children}
    </main>
  );
}
