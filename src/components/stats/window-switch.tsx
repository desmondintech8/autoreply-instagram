"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  SegmentedControl,
  SegmentedItem,
} from "@/components/ui/segmented-control";

// See planning/02-design.md#scr-03-home

export function WindowSwitch({ days }: { days: 7 | 30 }) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <SegmentedControl
      aria-label="time range"
      value={String(days)}
      onValueChange={(value) => {
        if (value) router.replace(`${pathname}?days=${value}`);
      }}
      className="w-full sm:w-auto"
    >
      <SegmentedItem value="7" className="flex-1">
        7 days
      </SegmentedItem>
      <SegmentedItem value="30" className="flex-1">
        30 days
      </SegmentedItem>
    </SegmentedControl>
  );
}
