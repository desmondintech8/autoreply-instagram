"use client";

import { Eye, EyeSlash } from "@phosphor-icons/react/ssr";
import { useActionState, useEffect, useRef, useState } from "react";
import { Banner } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type SignInState, signIn } from "./actions";

// See planning/02-design.md#scr-01-sign-in (CP-20, CP-21)

const messages = {
  invalid: "wrong username or password",
  locked: "too many tries. wait 15 minutes, then try again.",
  setup: "sign-in is off. reload the page to see what is missing.",
} as const;

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(
    signIn,
    {},
  );
  const [show, setShow] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.error) passwordRef.current?.focus();
  }, [state]);

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Label htmlFor="username">username</Label>
        <Input
          id="username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          disabled={pending}
          defaultValue={state.username}
          key={state.username ?? ""}
        />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor="password">password</Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            ref={passwordRef}
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            disabled={pending}
            className="pr-12"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "hide password" : "show password"}
            aria-pressed={show}
            className="absolute top-0 right-0 flex h-(--control-h) w-12 items-center justify-center text-text-muted hover:text-text"
          >
            {show ? (
              <EyeSlash size={20} aria-hidden />
            ) : (
              <Eye size={20} aria-hidden />
            )}
          </button>
        </div>
      </div>
      {state.error ? (
        <Banner tone="danger">{messages[state.error]}</Banner>
      ) : null}
      <Button
        type="submit"
        size="lg"
        className="w-full"
        loading={pending}
        loadingLabel="signing in"
      >
        sign in
      </Button>
    </form>
  );
}
