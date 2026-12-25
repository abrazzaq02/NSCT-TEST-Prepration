"use client";

import { useState } from "react";
import { EXAM } from "@/config/exam";
import { PRACTICE_CRITERIA } from "@/config/practice";
import { formatDay } from "@/lib/dates";
import { scoreText, startDraft } from "@/lib/partB";
import type { PartBAttempt, Scenario } from "@/lib/types";

const { minutes, minWords, maxWords } = EXAM.partB;

/** Needs no saved data, so it is also the first thing the server sends. */
export function PromptIntro() {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-olive-dark sm:text-3xl">Prompt writing, Part B</h1>
        <p>Read a real-life problem, then write a prompt that would help an AI assistant solve it well.</p>
      </div>
      <section className="card space-y-3" aria-labelledby="instructions-heading">
        <h2 id="instructions-heading" className="text-xl font-bold text-olive-dark">
          Instructions
        </h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            You have <strong>{minutes} minutes</strong>. The clock keeps running if you close the page.
          </li>
          <li>
            Write{" "}
            <strong>
              {minWords} to {maxWords} words
            </strong>{" "}
            in English. Your text is saved as you type.
          </li>
          <li>Write the prompt only. Do not solve the problem yourself.</li>
          <li>After you submit, you cannot change it. You then get a practice score and feedback.</li>
        </ol>
        <p>
          The practice check looks at: <strong>{PRACTICE_CRITERIA.map(({ name }) => name.toLowerCase()).join(", ")}</strong>.
        </p>
      </section>
    </div>
  );
}

type ChooserProps = { scenarios: Scenario[]; attempts: PartBAttempt[]; onOpen: (id: string) => void };

export function PromptChooser({ scenarios, attempts, onOpen }: ChooserProps) {
  const done = new Set(attempts.map((entry) => entry.scenarioId));
  const [index, setIndex] = useState(() => Math.max(scenarios.findIndex(({ id }) => !done.has(id)), 0));
  const scenario = scenarios[index];

  return (
    <div className="space-y-6">
      <PromptIntro />

      {scenario ? (
        <section className="card space-y-4 border-2 border-olive" aria-labelledby="task-heading">
          <div aria-live="polite" className="space-y-2">
            <p className="text-sm font-medium">
              Task {index + 1} of {scenarios.length}
              {done.has(scenario.id) && <span className="text-good"> · ✓ Tried</span>}
            </p>
            <h2 id="task-heading" className="text-xl font-bold text-olive-dark">
              {scenario.title}
            </h2>
            <p>{scenario.situation}</p>
          </div>
          <p className="text-sm">The full details and limits appear when you start, and the clock starts too.</p>
          <button type="button" className="btn btn-primary w-full sm:w-auto" onClick={() => startDraft(scenario.id)}>
            Start writing
          </button>
          <div className="flex justify-between gap-2 border-t border-sage/50 pt-4">
            <button
              type="button"
              className="btn btn-secondary disabled:cursor-not-allowed disabled:opacity-60"
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
            >
              Previous task
            </button>
            <button
              type="button"
              className="btn btn-secondary disabled:cursor-not-allowed disabled:opacity-60"
              disabled={index === scenarios.length - 1}
              onClick={() => setIndex(index + 1)}
            >
              Next task
            </button>
          </div>
          <details>
            <summary className="min-h-11 cursor-pointer py-2 font-semibold text-olive-dark">See all tasks</summary>
            <fieldset className="mt-2 space-y-2">
              <legend className="sr-only">Choose a task</legend>
              {scenarios.map(({ id, title }, position) => (
                <label
                  key={id}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-olive bg-white px-3 py-2 has-checked:bg-sage/40 has-checked:font-semibold"
                >
                  <input
                    type="radio"
                    name="scenario"
                    checked={position === index}
                    onChange={() => setIndex(position)}
                    className="size-4 shrink-0 accent-olive-dark"
                  />
                  <span className="flex-1">{title}</span>
                  {done.has(id) && <span className="shrink-0 text-sm font-medium text-good">✓ Tried</span>}
                </label>
              ))}
            </fieldset>
          </details>
        </section>
      ) : (
        <p className="card">There are no prompt-writing tasks yet.</p>
      )}

      <section className="card space-y-2" aria-labelledby="past-heading">
        <h2 id="past-heading" className="text-xl font-bold text-olive-dark">
          Your past prompts
        </h2>
        {attempts.length === 0 ? (
          <p>You have not submitted a prompt yet.</p>
        ) : (
          <>
            <p className="text-sm">For practice only. These are not HEC scores.</p>
            <ul className="divide-y divide-sage/50">
              {[...attempts].reverse().map((entry) => {
                const title = scenarios.find(({ id }) => id === entry.scenarioId)?.title ?? "Removed task";
                return (
                  <li key={entry.id} className="flex items-center justify-between gap-4 py-3">
                    <span className="min-w-0">
                      <span className="block font-semibold">{title}</span>
                      <span className="text-sm">
                        {formatDay(entry.date)} · {scoreText(entry)}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary shrink-0"
                      aria-label={`Open feedback for ${title}, ${formatDay(entry.date)}`}
                      onClick={() => onOpen(entry.id)}
                    >
                      Feedback
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
