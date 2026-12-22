"use client";

import { Eye, EyeSlash } from "@phosphor-icons/react/ssr";
import { useState, useTransition } from "react";
import {
  connectAction,
  retrySubscribeAction,
} from "@/app/(dashboard)/settings/actions";
import { Banner, BannerLead } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/dialog";
import { FieldError, FieldHelp } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";

// See planning/02-design.md#scr-07-settings-instagram-connection

export function ConnectForm({
  connectedLast4,
}: {
  connectedLast4: string | null;
}) {
  const connected = connectedLast4 !== null;
  const [token, setToken] = useState("");
  const [shown, setShown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subscribeError, setSubscribeError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit(confirmReplace: boolean) {
    setError(null);
    setSubscribeError(null);
    startTransition(async () => {
      const result = await connectAction(token, confirmReplace);
      if (result.ok) {
        setToken("");
        toast.success(
          connected ? "token replaced" : `connected as @${result.username}`,
        );
        setSubscribeError(result.subscribeError);
        return;
      }
      if (result.reason === "needs_confirm") {
        setConfirmOpen(true);
        return;
      }
      setError(
        result.reason === "rejected"
          ? `instagram didn't accept that token. meta said: ${result.message}`
          : result.message,
      );
    });
  }

  function retry() {
    startTransition(async () => {
      const result = await retrySubscribeAction();
      if (result.ok) {
        setSubscribeError(null);
        toast.success("subscribed");
      } else {
        setSubscribeError(result.message);
      }
    });
  }

  return (
    <div className="grid gap-4">
      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (connected) setConfirmOpen(true);
          else submit(false);
        }}
      >
        <Label htmlFor="ig-token">long-lived token</Label>
        <div className="flex gap-2">
          <Input
            id="ig-token"
            mono
            type={shown ? "text" : "password"}
            autoComplete="off"
            spellCheck={false}
            value={token}
            onChange={(e) => setToken(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby="ig-token-help"
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label={shown ? "hide token" : "show token"}
            onClick={() => setShown((v) => !v)}
          >
            {shown ? (
              <EyeSlash size={20} aria-hidden />
            ) : (
              <Eye size={20} aria-hidden />
            )}
          </Button>
        </div>
        {error ? <FieldError>{error}</FieldError> : null}
        <FieldHelp id="ig-token-help">
          generate it in your meta app under generate access tokens. see the
          readme for the steps.
        </FieldHelp>
        <div>
          <Button
            type="submit"
            loading={pending && !confirmOpen}
            loadingLabel="checking with meta"
            disabled={token.trim() === ""}
          >
            {connected ? "replace token" : "connect"}
          </Button>
        </div>
      </form>

      {subscribeError ? (
        <Banner tone="warning">
          <BannerLead>couldn't subscribe to webhooks.</BannerLead> meta said:{" "}
          {subscribeError}
          <div className="mt-2">
            <Button variant="ghost" size="sm" onClick={retry} loading={pending}>
              retry subscribe
            </Button>
          </div>
        </Banner>
      ) : null}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogTitle>replace the connected token?</AlertDialogTitle>
          <AlertDialogDescription>
            the current token (ending ...{connectedLast4}) stops being used.
            rules and events stay.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel autoFocus>keep current</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setConfirmOpen(false);
                submit(true);
              }}
            >
              replace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
