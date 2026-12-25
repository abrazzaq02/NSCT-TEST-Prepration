"use client";

import { useIsTemporary } from "@/lib/useStored";

export function StorageNotice() {
  if (!useIsTemporary()) return null;
  return (
    <p role="alert" className="border-b border-bad bg-card px-4 py-3 text-center text-sm font-medium text-bad">
      Warning: this browser is not saving data. You can continue, but your progress will be lost when
      you close this tab.
    </p>
  );
}
