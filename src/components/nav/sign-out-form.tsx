import { SignOut } from "@phosphor-icons/react/ssr";

// See src/app/sign-out/route.ts

export function SignOutForm() {
  return (
    <form action="/sign-out" method="post">
      <button
        type="submit"
        className="flex h-11 w-full items-center gap-3 rounded-md px-3 text-label text-text-on-navy hover:bg-nav-hover"
      >
        <SignOut size={20} aria-hidden />
        sign out
      </button>
    </form>
  );
}
