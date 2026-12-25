"use client";

import { useCallback, useEffect, useRef } from "react";
import { isExpired } from "@/lib/attempt";
import { read, write } from "@/lib/storage";
import type { CurrentAttempt } from "@/lib/types";

// A longer gap usually means that the computer was asleep.
const LONGEST_GAP_SECONDS = 600;

/** Returns a function that changes and saves the test, and counts the time it is on screen. */
export function useAttemptSaver(attemptId: string) {
  const countingFrom = useRef<number | null>(null);

  const save = useCallback(
    (change: (attempt: CurrentAttempt) => Partial<CurrentAttempt> = () => ({})) => {
      // Always start from what is saved, so a second tab cannot undo answers.
      const latest = read("attempt");
      const now = Date.now();
      // Nothing may change after the time has ended.
      if (!latest || latest.id !== attemptId || isExpired(latest, now)) return;
      const gap = countingFrom.current === null ? 0 : (now - countingFrom.current) / 1000;
      countingFrom.current = now;
      write("attempt", {
        ...latest,
        activeSeconds: latest.activeSeconds + Math.min(Math.max(gap, 0), LONGEST_GAP_SECONDS),
        ...change(latest),
      });
    },
    [attemptId],
  );

  useEffect(() => {
    const pause = () => {
      if (countingFrom.current === null) return;
      save();
      countingFrom.current = null;
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") pause();
      else countingFrom.current = Date.now();
    };
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", pause);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", pause);
      pause();
    };
  }, [save]);

  return save;
}
