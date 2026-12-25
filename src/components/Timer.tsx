"use client";

import { useEffect, useEffectEvent, useState } from "react";

function formatClock(seconds: number): string {
  const two = (value: number) => String(value).padStart(2, "0");
  return `${Math.floor(seconds / 3600)}:${two(Math.floor((seconds % 3600) / 60))}:${two(seconds % 60)}`;
}

/** Counts down to `end` and calls `onEnd` when the time is over. */
export function Timer({ end, onEnd }: { end: number; onEnd: () => void }) {
  const [left, setLeft] = useState(() => Math.ceil((end - Date.now()) / 1000));
  const tick = useEffectEvent(() => {
    // Always worked out from the saved start time, so a refresh or a sleeping phone changes nothing.
    const seconds = Math.ceil((end - Date.now()) / 1000);
    setLeft(seconds);
    if (seconds <= 0) onEnd();
  });

  useEffect(() => {
    const first = window.setTimeout(() => tick(), 0);
    const interval = window.setInterval(() => tick(), 500);
    const onVisible = () => tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const warning = left <= 60 ? "Less than 1 minute left." : left <= 600 ? "Less than 10 minutes left." : "";
  return (
    <div
      className={`sticky top-2 z-10 flex flex-wrap items-center justify-between gap-x-4 rounded-xl border-2 bg-card px-4 py-2 shadow-sm ${
        warning ? "border-bad" : "border-olive"
      }`}
    >
      <p role="timer" className="font-bold tabular-nums">
        Time left: {formatClock(Math.max(left, 0))}
      </p>
      <p role="alert" className="text-sm font-semibold text-bad">
        {warning && `⚠ ${warning}`}
      </p>
    </div>
  );
}
