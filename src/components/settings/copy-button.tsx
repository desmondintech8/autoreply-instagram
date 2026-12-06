"use client";

import { CopySimple } from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";

// See planning/02-design.md#64-microcopy-voice-casual-lowercase-friendly-short-no-all-caps-no-exclamation-overload

export function CopyButton({ value, label }: { value: string; label: string }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        toast.success("copied");
      }}
    >
      <CopySimple size={20} aria-hidden />
    </Button>
  );
}
