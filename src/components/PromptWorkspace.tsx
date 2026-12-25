"use client";

import { useEffect, useRef, useState } from "react";
import { Confirm } from "@/components/Confirm";
import { Timer } from "@/components/Timer";
import { EXAM } from "@/config/exam";
import { countWords, draftEnd, saveText } from "@/lib/partB";
import { write } from "@/lib/storage";
import type { Draft, Scenario } from "@/lib/types";
import { useIsTemporary } from "@/lib/useStored";

const { minWords, maxWords } = EXAM.partB;

/** The title of each stage. It takes focus, so that a new stage is noticed. */
export function StageTitle({ children }: { children: React.ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, []);
  return (
    <h1 ref={heading} tabIndex={-1} className="text-2xl font-bold text-olive-dark outline-none sm:text-3xl">
      {children}
    </h1>
  );
}

export function ScenarioText({ scenario }: { scenario: Scenario | undefined }) {
  if (!scenario) return <p>This task is no longer available, but your text is saved.</p>;
  const lists = [
    ["What people told you", scenario.details],
    ["Constraints", scenario.constraints],
  ] as const;
  return (
    <div className="space-y-4">
      <p>{scenario.situation}</p>
      {lists.map(([title, items]) => (
        <div key={title}>
          <h3 className="font-semibold">{title}</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ))}
      <p className="rounded-xl bg-sage/25 p-3 font-semibold">Your task: {scenario.task}</p>
    </div>
  );
}

export function wordAdvice(words: number): string {
  if (words < minWords) return `${minWords - words} more to reach ${minWords}`;
  if (words > maxWords) return `${words - maxWords} over ${maxWords}`;
  return "within the limit";
}

type WorkspaceProps = { draft: Draft; scenario: Scenario | undefined; onSubmit: () => void };

export function PromptWorkspace({ draft, scenario, onSubmit }: WorkspaceProps) {
  const [asking, setAsking] = useState<"submit" | "discard" | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const notSaving = useIsTemporary();
  const words = countWords(draft.text);
  const characters = [...draft.text].length;
  const inRange = words >= minWords && words <= maxWords;

  return (
    <div className="space-y-5">
      <Timer end={draftEnd(draft)} onEnd={onSubmit} />
      <StageTitle>{scenario?.title ?? "Prompt writing"}</StageTitle>
      <details className="card" open>
        <summary className="cursor-pointer text-xl font-bold text-olive-dark">The problem</summary>
        <div className="mt-3">
          <ScenarioText scenario={scenario} />
        </div>
      </details>

      <div className="card space-y-3">
        <label htmlFor="prompt" className="block text-xl font-bold text-olive-dark">
          Your prompt
        </label>
        <p id="prompt-help" className="text-sm">
          Cover the context, the problem, what you want the AI to do, the limits, and the form of the answer.
        </p>
        <textarea
          id="prompt"
          className="field min-h-96 resize-y p-4 leading-relaxed"
          value={draft.text}
          onChange={(event) => {
            saveText(event.target.value);
            setSavedAt(new Date().toLocaleTimeString("en-GB"));
          }}
          aria-describedby="prompt-help word-count"
        />
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
          <p id="word-count" className={`font-medium ${inRange ? "text-good" : "text-ink"}`}>
            {inRange ? "✓ " : ""}
            {words} word{words === 1 ? "" : "s"}, {wordAdvice(words)}
          </p>
          <p className="text-sm tabular-nums">
            {characters} character{characters === 1 ? "" : "s"}
          </p>
        </div>
        {notSaving ? (
          <p className="text-sm font-semibold text-bad">✕ Not saved. Copy your text before you close this tab.</p>
        ) : (
          <p className="text-sm">
            {savedAt
              ? `✓ Saved in this browser at ${savedAt}`
              : words > 0
                ? "✓ Your saved text was restored"
                : "Your text is saved as you type."}
          </p>
        )}

        {asking === "submit" && (
          <Confirm
            text={
              inRange
                ? "Submit your prompt? You cannot change it afterwards."
                : `Your prompt has ${words} words. The test asks for ${minWords} to ${maxWords}. Submit it anyway?`
            }
            action="Yes, submit"
            onConfirm={onSubmit}
            onCancel={() => setAsking(null)}
          />
        )}
        {asking === "discard" && (
          <Confirm
            text="Discard this prompt? Your text will be lost."
            action="Yes, discard"
            onConfirm={() => write("draft", null)}
            onCancel={() => setAsking(null)}
          />
        )}
        {asking === null && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-primary disabled:cursor-not-allowed disabled:opacity-60"
              disabled={words === 0}
              onClick={() => setAsking("submit")}
            >
              Submit
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setAsking("discard")}>
              Discard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
