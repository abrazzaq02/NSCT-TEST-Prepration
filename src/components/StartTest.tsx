"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Confirm } from "@/components/Confirm";
import { isExpired, startTest, type TestSetup } from "@/lib/attempt";
import { read } from "@/lib/storage";

type Props = {
  programmeId: string;
  setup: TestSetup;
  label: string;
  /** Read out instead of the label when several buttons share one label. */
  description?: string;
  className?: string;
  disabled?: boolean;
};

export function StartTest({ programmeId, setup, label, description, className = "btn-primary", disabled }: Props) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "asking" | "starting">("idle");
  const [error, setError] = useState("");

  async function start() {
    setState("starting");
    setError("");
    const result = await startTest(programmeId, setup);
    if (result.ok) {
      router.push("/test");
      return;
    }
    setError(result.error);
    setState("idle");
  }

  if (state === "asking") {
    return (
      <Confirm
        text="You have an unfinished test. Starting a new one will discard it."
        action="Discard it and start"
        onConfirm={start}
        onCancel={() => setState("idle")}
      />
    );
  }
  return (
    <div className="space-y-2">
      <button
        type="button"
        className={`btn ${className} disabled:cursor-not-allowed disabled:opacity-60`}
        aria-label={description}
        disabled={disabled || state === "starting"}
        onClick={() => {
          const unfinished = read("attempt");
          if (unfinished && !isExpired(unfinished)) setState("asking");
          else start();
        }}
      >
        {state === "starting" ? "Starting…" : label}
      </button>
      {error && (
        <p role="alert" className="font-medium text-bad">
          ✕ Error: {error}
        </p>
      )}
    </div>
  );
}
