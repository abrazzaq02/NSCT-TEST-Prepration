"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Empty, LoadFailed, Loading } from "@/components/Notice";
import { AnsweredOptions, Explanation, LETTERS, QuestionText } from "@/components/QuestionParts";
import { courseName, isCore } from "@/config/exam";
import { endTime, submitTest } from "@/lib/attempt";
import { MODE_NAMES } from "@/lib/modes";
import type { QuestionMap } from "@/lib/questions";
import { write } from "@/lib/storage";
import type { AttemptQuestion, CurrentAttempt } from "@/lib/types";
import { useAttemptSaver } from "@/lib/useAttemptSaver";
import { useQuestions } from "@/lib/useQuestions";
import { useStored } from "@/lib/useStored";

export function TestPanel() {
  const attempt = useStored("attempt");
  const router = useRouter();
  const [submitted, setSubmitted] = useState(false);
  const { questions, failed, retry } = useQuestions(attempt?.questions.map((item) => item.course) ?? []);

  // A question may have been removed from the site since this test began.
  const missing = Boolean(attempt && questions && attempt.questions.some((item) => !questions.has(item.id)));
  useEffect(() => {
    if (!missing || !attempt || !questions) return;
    const left = attempt.questions.filter((item) => questions.has(item.id));
    write("attempt", left.length === 0 ? null : { ...attempt, questions: left, position: 0 });
  }, [missing, attempt, questions]);

  if (submitted) return <Loading text="Opening your result…" />;
  if (attempt === undefined) return <Loading />;
  if (attempt === null) {
    return (
      <Empty
        title="No test in progress"
        text="Choose a practice mode to start a test."
        href="/practice"
        action="Go to Practice"
      />
    );
  }
  if (failed) return <LoadFailed onRetry={retry} />;
  if (!questions || missing || attempt.questions.length === 0) return <Loading text="Loading your test…" />;

  return (
    <Runner
      key={attempt.id}
      attempt={attempt}
      questions={questions}
      onSubmit={() => {
        setSubmitted(true);
        submitTest(attempt.id, questions);
        router.replace("/result");
      }}
    />
  );
}

type RunnerProps = { attempt: CurrentAttempt; questions: QuestionMap; onSubmit: () => void };

function Runner({ attempt, questions, onSubmit }: RunnerProps) {
  const save = useAttemptSaver(attempt.id);
  const heading = useRef<HTMLHeadingElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const items = attempt.questions;
  const position = Math.min(Math.floor(attempt.position), items.length - 1);
  const item = items[position];
  const question = questions.get(item.id);
  const answered = items.filter((entry) => entry.selected !== null).length;
  const end = endTime(attempt);
  if (!question) return null;

  const goTo = (index: number) => {
    save(() => ({ position: index }));
    dialog.current?.close();
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: "nearest" });
  };
  const change = (values: Partial<AttemptQuestion>) =>
    save((latest) => ({
      questions: latest.questions.map((entry) =>
        // Once the answer has been shown, only the mark can change.
        entry.id !== item.id || (entry.revealed && !("marked" in values)) ? entry : { ...entry, ...values },
      ),
    }));

  return (
    <div className="space-y-5">
      {end !== null && <Timer end={end} onEnd={onSubmit} />}
      <div className="space-y-2">
        <p className="flex flex-wrap justify-between gap-x-4 text-sm font-medium">
          <span>{MODE_NAMES[attempt.mode]}</span>
          <span>
            {answered} of {items.length} answered
          </span>
        </p>
        <div className="h-2 overflow-hidden rounded-full bg-sage/40" aria-hidden="true">
          <div className="h-full bg-olive" style={{ width: `${(answered / items.length) * 100}%` }} />
        </div>
      </div>

      <section className="card space-y-4" aria-labelledby="question-heading">
        <div>
          <h1
            id="question-heading"
            ref={heading}
            tabIndex={-1}
            className="scroll-mt-28 text-xl font-bold text-olive-dark outline-none"
          >
            Question {position + 1} of {items.length}
          </h1>
          <p className="text-sm">
            {isCore(item.course) ? "Section I" : "Section II"} · {courseName(item.course)}
          </p>
        </div>
        <QuestionText question={question} />

        {item.revealed ? (
          <div role="status" className="space-y-4">
            <p className={`text-lg font-bold ${item.selected === question.correctIndex ? "text-good" : "text-bad"}`}>
              {item.selected === question.correctIndex ? "✓ Correct" : "✕ Incorrect"}
            </p>
            <AnsweredOptions question={question} item={item} />
            <Explanation question={question} />
          </div>
        ) : (
          <fieldset className="space-y-2">
            <legend className="sr-only">Options</legend>
            {item.optionOrder.map((original, index) => (
              <label
                key={original}
                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-olive bg-white p-3 has-checked:bg-sage/40 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-olive-dark"
              >
                <input
                  type="radio"
                  name={item.id}
                  checked={item.selected === original}
                  onChange={() => change({ selected: original })}
                  className="mt-1 size-4 shrink-0 accent-olive-dark outline-none"
                />
                <span className="font-semibold">{LETTERS[index]}.</span>
                <span className="min-w-0 break-words">{question.options[original]}</span>
              </label>
            ))}
          </fieldset>
        )}

        <div className="flex flex-wrap gap-2">
          {attempt.feedback === "each" && !item.revealed && (
            <button
              type="button"
              className="btn btn-primary disabled:cursor-not-allowed disabled:opacity-60"
              disabled={item.selected === null}
              onClick={() => {
                change({ revealed: true });
                heading.current?.focus();
              }}
            >
              Check answer
            </button>
          )}
          {!item.revealed && (
            <button
              type="button"
              className="btn btn-secondary disabled:cursor-not-allowed disabled:opacity-60"
              disabled={item.selected === null}
              onClick={() => change({ selected: null })}
            >
              Clear
            </button>
          )}
          <button
            type="button"
            className={`btn btn-secondary ${item.marked ? "bg-sage/40" : ""}`}
            aria-pressed={item.marked}
            onClick={() => change({ marked: !item.marked })}
          >
            {item.marked ? "⚑ Marked for review" : "⚐ Mark for review"}
          </button>
        </div>
      </section>

      <div className="flex gap-2">
        <button
          type="button"
          className="btn btn-secondary flex-1 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={position === 0}
          onClick={() => goTo(position - 1)}
        >
          Previous
        </button>
        {position < items.length - 1 ? (
          <button type="button" className="btn btn-primary flex-1" onClick={() => goTo(position + 1)}>
            Next
          </button>
        ) : (
          <button type="button" className="btn btn-primary flex-1" onClick={() => dialog.current?.showModal()}>
            Finish
          </button>
        )}
      </div>

      <Palette items={items} position={position} onChoose={goTo} />

      <button type="button" className="btn btn-secondary w-full" onClick={() => dialog.current?.showModal()}>
        Submit test
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="submit-heading"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-card p-5 text-ink backdrop:bg-ink/60"
      >
        <SubmitCheck items={items} onChoose={goTo} onCancel={() => dialog.current?.close()} onSubmit={onSubmit} />
      </dialog>
    </div>
  );
}

function formatClock(seconds: number): string {
  const two = (value: number) => String(value).padStart(2, "0");
  return `${Math.floor(seconds / 3600)}:${two(Math.floor((seconds % 3600) / 60))}:${two(seconds % 60)}`;
}

function Timer({ end, onEnd }: { end: number; onEnd: () => void }) {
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

type PaletteProps = { items: AttemptQuestion[]; position: number; onChoose: (index: number) => void };

function Palette({ items, position, onChoose }: PaletteProps) {
  return (
    <nav className="card space-y-3" aria-labelledby="palette-heading">
      <h2 id="palette-heading" className="font-bold text-olive-dark">
        All questions
      </h2>
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
        {items.map((item, index) => {
          const answered = item.selected !== null;
          const state = `${answered ? "answered" : "unanswered"}${item.marked ? ", marked for review" : ""}`;
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-label={`Question ${index + 1}, ${state}`}
                aria-current={index === position ? "step" : undefined}
                onClick={() => onChoose(index)}
                className={`relative h-11 w-full cursor-pointer rounded-lg border font-semibold ${
                  answered ? "border-olive-dark bg-olive-dark text-card" : "border-olive bg-white text-ink"
                } ${index === position ? "ring-3 ring-olive ring-offset-2 ring-offset-card" : ""}`}
              >
                {index + 1}
                {item.marked && <span className="absolute top-0 right-1 text-xs">⚑</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-hidden="true">
        <li>
          <span className="mr-1 inline-block size-3 rounded-sm bg-olive-dark" />
          Answered
        </li>
        <li>
          <span className="mr-1 inline-block size-3 rounded-sm border border-olive bg-white" />
          Unanswered
        </li>
        <li>⚑ Marked</li>
        <li>
          <span className="mr-1 inline-block size-3 rounded-sm ring-2 ring-olive" />
          Current
        </li>
      </ul>
    </nav>
  );
}

type SubmitCheckProps = {
  items: AttemptQuestion[];
  onChoose: (index: number) => void;
  onCancel: () => void;
  onSubmit: () => void;
};

function SubmitCheck({ items, onChoose, onCancel, onSubmit }: SubmitCheckProps) {
  const unanswered = items.flatMap((item, index) => (item.selected === null ? [index] : []));
  return (
    <div className="space-y-4">
      <h2 id="submit-heading" className="text-xl font-bold text-olive-dark">
        Submit this test?
      </h2>
      <p>
        Answered: <strong>{items.length - unanswered.length}</strong> · Unanswered:{" "}
        <strong>{unanswered.length}</strong> · Marked: <strong>{items.filter((item) => item.marked).length}</strong>
      </p>
      {unanswered.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-medium">Go to an unanswered question:</p>
          <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto p-1">
            {unanswered.map((index) => (
              <button
                key={index}
                type="button"
                aria-label={`Question ${index + 1}`}
                className="size-11 cursor-pointer rounded-lg border border-olive bg-white font-semibold"
                onClick={() => onChoose(index)}
              >
                {index + 1}
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="font-medium">No negative marking. Try every question.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Keep working
        </button>
        <button type="button" className="btn btn-primary" onClick={onSubmit}>
          Submit
        </button>
      </div>
    </div>
  );
}
