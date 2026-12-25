"use client";

import { useSyncExternalStore } from "react";
import { isTemporary, read, subscribe, type StorageKey } from "@/lib/storage";
import type { StoredData } from "@/lib/types";

/** undefined while the page is loading, null when nothing is saved. */
export function useStored<K extends StorageKey>(key: K): StoredData[K] | null | undefined {
  return useSyncExternalStore<StoredData[K] | null | undefined>(
    subscribe,
    () => read(key),
    () => undefined,
  );
}

export function useIsTemporary(): boolean {
  return useSyncExternalStore(subscribe, isTemporary, () => false);
}
