"use client";

import {
  BellRinging,
  BellSlash,
  PaperPlaneRight,
} from "@phosphor-icons/react/ssr";
import { useEffect, useState, useTransition } from "react";
import {
  isSubscribedAction,
  removePushSubscriptionAction,
  savePushSubscriptionAction,
  sendTestPushAction,
} from "@/app/(dashboard)/settings/push-actions";
import { Banner } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/sonner";

// See planning/02-design.md#scr-09-settings-push-alerts (CP-07, CP-08, CP-48, CP-83)

type Status =
  | "loading"
  | "unsupported"
  | "ios_install"
  | "off"
  | "on"
  | "denied";

const PUSHED_FOR = [
  "instagram token expiring in 7 days, or the daily refresh failed",
  "no webhooks from meta for 3 days",
  "DMs failing (at most once an hour)",
  "the 750 an hour DM limit was hit",
  "a post gets 20+ matched comments in an hour",
];

function toKey(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4))
    .replaceAll("-", "+")
    .replaceAll("_", "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function isIosBrowserTab(): boolean {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  await navigator.serviceWorker.register("/sw.js");
  return navigator.serviceWorker.ready;
}

export function PushPanel({ publicKey }: { publicKey: string | null }) {
  const [status, setStatus] = useState<Status>("loading");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      setStatus(isIosBrowserTab() ? "ios_install" : "unsupported");
      return;
    }
    if (Notification.permission === "denied") {
      setStatus("denied");
      return;
    }
    registration()
      .then((reg) => reg.pushManager.getSubscription())
      .then(async (sub) => {
        if (!sub) return setStatus("off");
        setStatus((await isSubscribedAction(sub.endpoint)) ? "on" : "off");
      })
      .catch(() => setStatus("off"));
  }, []);

  function turnOn() {
    if (!publicKey) return;
    startTransition(async () => {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "off");
        return;
      }
      try {
        const reg = await registration();
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: toKey(publicKey),
          }));
        const result = await savePushSubscriptionAction(sub.toJSON());
        if (!result.ok) throw new Error("save failed");
        setStatus("on");
        toast.success("alerts are on for this device");
      } catch {
        toast.error("couldn't turn alerts on. try again");
      }
    });
  }

  function turnOff() {
    startTransition(async () => {
      const reg = await registration();
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await removePushSubscriptionAction(sub.endpoint);
        await sub.unsubscribe().catch(() => undefined);
      }
      setStatus("off");
    });
  }

  function sendTest() {
    startTransition(async () => {
      const { sent } = await sendTestPushAction();
      if (sent > 0) toast.success("test alert sent. check your device.");
      else toast.error("no device got it. turn alerts off and on again");
    });
  }

  return (
    <Card id="push" className="scroll-mt-20">
      <CardHeader>
        <CardTitle>push alerts</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        {!publicKey ? (
          <Banner tone="info">
            push needs <code className="font-mono">VAPID_PUBLIC_KEY</code>,{" "}
            <code className="font-mono">VAPID_PRIVATE_KEY</code> and{" "}
            <code className="font-mono">VAPID_SUBJECT</code>. run{" "}
            <code className="font-mono">npm run vapid</code>, add them to your
            env vars and redeploy.
          </Banner>
        ) : status === "unsupported" ? (
          <Banner tone="info">this browser can't do push alerts.</Banner>
        ) : status === "ios_install" ? (
          <Banner tone="info">
            on iphone, add this app to your home screen first, then turn alerts
            on.
          </Banner>
        ) : status === "denied" ? (
          <Banner tone="warning">
            alerts are blocked for this site. allow notifications in your
            browser settings, then try again.
          </Banner>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="inline-flex items-center gap-2 text-body text-text">
              {status === "on" ? (
                <BellRinging size={20} aria-hidden />
              ) : (
                <BellSlash size={20} aria-hidden />
              )}
              {status === "loading"
                ? "checking this device..."
                : status === "on"
                  ? "on for this device"
                  : "off"}
            </p>
            <div className="flex flex-wrap gap-2">
              {status === "on" ? (
                <>
                  <Button
                    variant="secondary"
                    onClick={sendTest}
                    disabled={pending}
                  >
                    <PaperPlaneRight size={18} aria-hidden />
                    send test
                  </Button>
                  <Button variant="ghost" onClick={turnOff} disabled={pending}>
                    turn off
                  </Button>
                </>
              ) : (
                <Button
                  onClick={turnOn}
                  loading={pending}
                  loadingLabel="turning on"
                  disabled={status === "loading"}
                >
                  turn on alerts
                </Button>
              )}
            </div>
          </div>
        )}
        <div className="grid gap-1">
          <p className="text-label text-text">you'll get a push when</p>
          <ul className="list-disc pl-5 text-caption text-text-muted">
            {PUSHED_FOR.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
