"use client";

import { reportUrl } from "@/lib/report";
import { write } from "@/lib/storage";
import type { AttemptQuestion, Language, Question } from "@/lib/types";
import { useStored } from "@/lib/useStored";

export const LETTERS = ["A", "B", "C", "D"];

export function QuestionText({ question }: { question: Question }) {
  return (
    <>
      <p className="text-lg font-semibold break-words">{question.question}</p>
      {question.code && (
        <figure>
          <figcaption className="mb-1 text-sm font-medium text-olive-dark">{question.codeLanguage}</figcaption>
          <pre
            tabIndex={0}
            aria-label={`${question.codeLanguage} code`}
            className="overflow-x-auto rounded-xl border border-sage bg-white p-3 font-mono text-sm leading-relaxed"
          >
            <code>{question.code}</code>
          </pre>
        </figure>
      )}
    </>
  );
}

/** The options in the order the student saw them, with the right and chosen ones named. */
export function AnsweredOptions({ question, item }: { question: Question; item: AttemptQuestion }) {
  return (
    <ul className="space-y-2">
      {item.optionOrder.map((original, position) => {
        const correct = original === question.correctIndex;
        const chosen = original === item.selected;
        const look = correct
          ? "border-2 border-good bg-good/10"
          : chosen
            ? "border-2 border-bad bg-bad/10"
            : "border-sage bg-white";
        return (
          <li key={original} className={`flex gap-3 rounded-xl border p-3 ${look}`}>
            <span className="font-semibold">{LETTERS[position]}.</span>
            <span className="min-w-0 break-words">
              {question.options[original]}
              {(correct || chosen) && (
                <span className={`block text-sm font-semibold ${correct ? "text-good" : "text-bad"}`}>
                  {correct ? `✓ Correct answer${chosen ? " (your answer)" : ""}` : "✕ Your answer"}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

const LANGUAGES: { id: Language; label: string }[] = [
  { id: "en", label: "English" },
  { id: "ur", label: "Roman Urdu" },
];

/** Text in English or Roman Urdu, with a switch that remembers the choice. */
export function Bilingual({ title, en, ur }: { title: string; en: string; ur: string }) {
  const language = useStored("language") ?? "en";
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-olive-dark">{title}</h3>
        <div role="group" aria-label="Explanation language" className="flex gap-1">
          {LANGUAGES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={language === id}
              onClick={() => write("language", id)}
              className={`min-h-11 cursor-pointer rounded-lg border border-olive-dark px-3 text-sm font-semibold ${
                language === id ? "bg-olive-dark text-card" : "bg-card text-olive-dark"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p lang={language === "ur" ? "ur-Latn" : "en"} className="break-words">
        {language === "ur" ? ur : en}
      </p>
    </>
  );
}

export function Explanation({ question }: { question: Question }) {
  return (
    <div className="space-y-3 rounded-xl bg-sage/25 p-4">
      <Bilingual title="Explanation" en={question.explanationEn} ur={question.explanationUr} />
      {!question.reviewed && (
        <p className="text-sm">
          <span className="rounded-md border border-olive px-2 py-0.5 font-medium">Not yet reviewed</span>
        </p>
      )}
      <div>
        <a
          href={reportUrl(question)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center font-semibold text-olive-dark underline underline-offset-4"
        >
          Report a mistake
          <span className="sr-only"> in question {question.id} (opens in a new tab)</span>
        </a>
        <p className="text-sm">Opens GitHub in a new tab. You need a free account, and reports are public.</p>
      </div>
    </div>
  );
}
