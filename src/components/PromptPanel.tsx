"use client";

import { useEffect, useRef, useState } from "react";
import { Confirm } from "@/components/Confirm";
import { Empty, LoadFailed, Loading } from "@/components/Notice";
import { Bilingual } from "@/components/QuestionParts";
import { Timer } from "@/components/Timer";
import { bandFor, EXAM, POINTS_PER_CHECK, RUBRIC } from "@/config/exam";
import { formatDay } from "@/lib/dates";
import {
  countWords,
  draftEnd,
  finishDraft,
  loadScenarios,
  marksFor,
  saveText,
  startDraft,
  submitDraft,
  tickId,
  toggleTick,
  totalOf,
} from "@/lib/partB";
import { write } from "@/lib/storage";
import type { Draft, PartBAttempt, Scenario } from "@/lib/types";
import { useStored } from "@/lib/useStored";

const { minutes, marks: MAX_MARKS, minWords, maxWords } = EXAM.partB;
const SELF_ASSESSED = "Self-assessed, not an HEC score";

export function PromptPanel() {
  const student = useStored("student");
  const draft = useStored("draft");
  const attempts = useStored("partB");
  const [scenarios, setScenarios] = useState<Scenario[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadScenarios().then(
      (list) => active && setScenarios(list),
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, [tries]);

  if (student === undefined || draft === undefined || attempts === undefined) return <Loading />;
  if (student === null) {
    return (
      <Empty
        title="Prompt writing"
        text="First tell us your name and programme, so your work can be saved."
        href="/"
        action="Add your details"
      />
    );
  }
  if (failed && !scenarios) {
    return (
      <LoadFailed
        onRetry={() => {
          setFailed(false);
          setTries(tries + 1);
        }}
      />
    );
  }
  if (!scenarios) return <Loading />;

  const find = (id: string) => scenarios.find((scenario) => scenario.id === id);
  if (draft) {
    return draft.submittedAt === null ? (
      <Writing key={draft.id} draft={draft} scenario={find(draft.scenarioId)} />
    ) : (
      <Marking draft={draft} scenario={find(draft.scenarioId)} onFinish={() => setOpenId(finishDraft())} />
    );
  }
  const open = attempts?.find((entry) => entry.id === openId);
  if (open) return <Review key={open.id} attempt={open} scenario={find(open.scenarioId)} onClose={() => setOpenId(null)} />;
  return <Chooser scenarios={scenarios} attempts={attempts ?? []} onOpen={setOpenId} />;
}

/** The title of each stage. It takes focus, so that a new stage is noticed. */
function StageTitle({ children }: { children: React.ReactNode }) {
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

type ChooserProps = { scenarios: Scenario[]; attempts: PartBAttempt[]; onOpen: (id: string) => void };

function Chooser({ scenarios, attempts, onOpen }: ChooserProps) {
  const [chosen, setChosen] = useState("");
  const done = new Set(attempts.map((entry) => entry.scenarioId));

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-olive-dark sm:text-3xl">Prompt writing, Part B</h1>
        <p>
          Read a real-life problem and write a prompt of {minWords} to {maxWords} words for an AI assistant. You have{" "}
          {minutes} minutes. Then you mark your own work and see a strong sample answer.
        </p>
      </div>

      <details className="card">
        <summary className="cursor-pointer font-bold text-olive-dark">What does a strong prompt cover?</summary>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>The context, and the exact problem in one or two sentences</li>
          <li>The inputs you have and the outputs you want</li>
          <li>The constraints, the missing information and your assumptions</li>
          <li>Two or more methods to compare, with a simple baseline</li>
          <li>How success will be measured and tested</li>
          <li>Limits, risks, privacy and safety</li>
          <li>The form of the answer, and how you will check that the AI is right</li>
        </ul>
      </details>

      <div className="card space-y-4">
        <fieldset>
          <legend className="mb-2 text-xl font-bold text-olive-dark">Choose a scenario</legend>
          <div className="space-y-2">
            {scenarios.map(({ id, title }) => (
              <label
                key={id}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-olive bg-white px-3 py-2 has-checked:bg-sage/40 has-checked:font-semibold"
              >
                <input
                  type="radio"
                  name="scenario"
                  checked={chosen === id}
                  onChange={() => setChosen(id)}
                  className="size-4 shrink-0 accent-olive-dark"
                />
                <span className="flex-1">{title}</span>
                {done.has(id) && <span className="shrink-0 text-sm font-medium text-good">✓ Tried</span>}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="text-sm">
          The {minutes}-minute clock starts when you press the button. It keeps running if you close the page.
        </p>
        <button
          type="button"
          className="btn btn-primary disabled:cursor-not-allowed disabled:opacity-60"
          disabled={chosen === ""}
          onClick={() => startDraft(chosen)}
        >
          Start writing
        </button>
      </div>

      {attempts.length > 0 && (
        <section className="card space-y-2" aria-labelledby="past-heading">
          <h2 id="past-heading" className="text-xl font-bold text-olive-dark">
            Your past prompts
          </h2>
          <p className="text-sm">{SELF_ASSESSED}.</p>
          <ul className="divide-y divide-sage/50">
            {[...attempts].reverse().map((entry) => {
              const title = scenarios.find((scenario) => scenario.id === entry.scenarioId)?.title ?? "Removed scenario";
              return (
                <li key={entry.id} className="flex items-center justify-between gap-4 py-2">
                  <span className="min-w-0">
                    <span className="block font-semibold">{title}</span>
                    <span className="text-sm">
                      {formatDay(entry.date)} · {entry.total}/{MAX_MARKS} · {bandFor(entry.total)}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary shrink-0"
                    aria-label={`Review ${title}, ${formatDay(entry.date)}`}
                    onClick={() => onOpen(entry.id)}
                  >
                    Review
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function ScenarioText({ scenario }: { scenario: Scenario | undefined }) {
  if (!scenario) return <p>This scenario is no longer available, but your text is saved.</p>;
  const lists = [
    ["What people told you", scenario.details],
    ["Constraints", scenario.constraints],
  ] as const;
  return (
    <div className="space-y-3">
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
      <p className="font-semibold">Your task: {scenario.task}</p>
    </div>
  );
}

function wordAdvice(words: number): string {
  if (words < minWords) return `${minWords - words} more to reach ${minWords}`;
  if (words > maxWords) return `${words - maxWords} over ${maxWords}`;
  return "within the limit";
}

type StageProps = { draft: Draft; scenario: Scenario | undefined };

function Writing({ draft, scenario }: StageProps) {
  const [asking, setAsking] = useState<"submit" | "discard" | null>(null);
  const words = countWords(draft.text);
  const inRange = words >= minWords && words <= maxWords;

  return (
    <div className="space-y-5">
      <Timer end={draftEnd(draft)} onEnd={submitDraft} />
      <StageTitle>{scenario?.title ?? "Prompt writing"}</StageTitle>
      <section className="card" aria-label="Scenario">
        <ScenarioText scenario={scenario} />
      </section>

      <div className="card space-y-3">
        <label htmlFor="prompt" className="block text-xl font-bold text-olive-dark">
          Your prompt
        </label>
        <textarea
          id="prompt"
          className="field min-h-80 leading-relaxed"
          value={draft.text}
          onChange={(event) => saveText(event.target.value)}
          aria-describedby="word-count"
        />
        <p id="word-count" className={`font-medium ${inRange ? "text-good" : "text-ink"}`}>
          {inRange ? "✓ " : ""}
          {words} word{words === 1 ? "" : "s"}, {wordAdvice(words)}
        </p>
        <p className="text-sm">Your text is saved as you type.</p>

        {asking === "submit" && (
          <Confirm
            text={
              inRange
                ? "Submit your prompt? You cannot change it afterwards."
                : `Your prompt has ${words} words. The test asks for ${minWords} to ${maxWords}. Submit it anyway?`
            }
            action="Yes, submit"
            onConfirm={submitDraft}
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
          <div className="flex flex-wrap gap-2">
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

function YourText({ text }: { text: string }) {
  const words = countWords(text);
  return (
    <section className="card space-y-3" aria-labelledby="your-text-heading">
      <h2 id="your-text-heading" className="text-xl font-bold text-olive-dark">
        Your prompt
      </h2>
      <p className="text-sm font-medium">
        {words} words, {wordAdvice(words)}
      </p>
      <p className="break-words whitespace-pre-wrap">{text || "You did not write anything."}</p>
    </section>
  );
}

function Marking({ draft, scenario, onFinish }: StageProps & { onFinish: () => void }) {
  const marks = marksFor(draft.ticked);
  return (
    <div className="space-y-5">
      <StageTitle>Mark your prompt</StageTitle>
      {draft.submittedAt !== null && draft.submittedAt >= draftEnd(draft) && (
        <p className="font-semibold">The time ended, so your prompt was submitted automatically.</p>
      )}
      <p>
        Read your prompt again. Tick a line only if you can point to it in your text. Each tick is worth{" "}
        {POINTS_PER_CHECK} marks. The sample answer appears after you finish.
      </p>
      <YourText text={draft.text} />
      <details className="card">
        <summary className="cursor-pointer font-bold text-olive-dark">Read the scenario again</summary>
        <div className="mt-3">
          <ScenarioText scenario={scenario} />
        </div>
      </details>
      {RUBRIC.map(({ code, name, marks: max, checks }) => (
        <fieldset key={code} className="card">
          <legend className="float-left mb-2 w-full font-bold text-olive-dark">
            {code}: {name} ({marks[code]}/{max})
          </legend>
          <div className="clear-both space-y-1">
            {checks.map((check, index) => {
              const id = tickId(code, index);
              return (
                <label key={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
                  <input
                    type="checkbox"
                    checked={draft.ticked.includes(id)}
                    onChange={() => toggleTick(id)}
                    className="mt-0.5 size-5 shrink-0 accent-olive-dark"
                  />
                  <span>{check}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      <div className="card space-y-3">
        <p className="text-xl font-bold text-olive-dark" role="status">
          Total: {totalOf(marks)}/{MAX_MARKS}
        </p>
        <p className="text-sm">{SELF_ASSESSED}.</p>
        <button type="button" className="btn btn-primary" onClick={onFinish}>
          Finish and see the sample answer
        </button>
      </div>
    </div>
  );
}

type ReviewProps = { attempt: PartBAttempt; scenario: Scenario | undefined; onClose: () => void };

function Review({ attempt, scenario, onClose }: ReviewProps) {
  return (
    <div className="space-y-5">
      <StageTitle>{scenario?.title ?? "Your prompt"}</StageTitle>
      <section className="card space-y-4" aria-label="Your marks">
        <p>
          <span className="text-4xl font-bold text-olive-dark">
            {attempt.total}/{MAX_MARKS}
          </span>{" "}
          <span className="text-xl font-semibold">{bandFor(attempt.total)}</span>
        </p>
        <p className="font-medium">{SELF_ASSESSED}</p>
        <ul className="divide-y divide-sage/50">
          {RUBRIC.map(({ code, name, marks }) => (
            <li key={code} className="flex justify-between gap-4 py-2">
              <span>
                {code}: {name}
              </span>
              <span className="shrink-0 font-semibold">
                {attempt.marks[code]}/{marks}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {scenario && (
        <>
          <section className="card space-y-3" aria-labelledby="missing-heading">
            <h2 id="missing-heading" className="text-xl font-bold text-olive-dark">
              Information that was missing
            </h2>
            <p>Did your prompt ask for these?</p>
            <ul className="list-disc space-y-1 pl-5">
              {scenario.missing.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
          <section className="card space-y-4" aria-labelledby="sample-heading">
            <h2 id="sample-heading" className="text-xl font-bold text-olive-dark">
              A strong sample answer
            </h2>
            <p className="text-sm">
              This is one good way to write it, not the only one. {countWords(scenario.sampleAnswer)} words.
            </p>
            <p className="break-words whitespace-pre-wrap">{scenario.sampleAnswer}</p>
            <div className="space-y-3 rounded-xl bg-sage/25 p-4">
              <Bilingual title="Why it earns marks" en={scenario.whyEn} ur={scenario.whyUr} />
            </div>
          </section>
        </>
      )}
      <YourText text={attempt.text} />
      <button type="button" className="btn btn-primary" onClick={onClose}>
        Back to scenarios
      </button>
    </div>
  );
}
