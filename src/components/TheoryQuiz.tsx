"use client";

import { useRef, useState } from "react";
import { LETTERS } from "@/components/QuestionParts";
import { RichText } from "@/components/RichText";
import { saveTheory } from "@/components/TheoryProgress";
import type { TheoryQuestion } from "@/lib/types";

/** Questions from the study notes. The answers appear after "Check answers". */
export function TheoryQuiz({ id, questions }: { id: string; questions: TheoryQuestion[] }) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const top = useRef<HTMLParagraphElement>(null);

  const answered = Object.keys(answers).length;
  const correct = questions.filter((question, index) => answers[index] === question.correctIndex).length;

  function check() {
    setChecked(true);
    saveTheory(id, { score: { correct, total: questions.length } });
    top.current?.focus();
  }

  function restart() {
    setAnswers({});
    setChecked(false);
    top.current?.focus();
  }

  return (
    <div className="space-y-6">
      <p ref={top} tabIndex={-1} role="status" className="scroll-mt-4 text-lg font-semibold">
        {checked
          ? `You got ${correct} of ${questions.length} correct.`
          : `Choose an answer for ${questions.length === 1 ? "the question" : `all ${questions.length} questions`}, then check them.`}
      </p>
      <ol className="space-y-6">
        {questions.map((question, index) => (
          <li key={index}>
            <fieldset disabled={checked} className="min-w-0 space-y-2">
              <legend className="mb-2 font-semibold break-words">
                {index + 1}. <RichText text={question.question} />
              </legend>
              {question.options.map((option, position) => {
                const chosen = answers[index] === position;
                const right = checked && position === question.correctIndex;
                const wrong = checked && chosen && !right;
                const look = right
                  ? "border-2 border-good bg-good/10"
                  : wrong
                    ? "border-2 border-bad bg-bad/10"
                    : "border-sage bg-white has-checked:border-olive-dark has-checked:bg-sage/40";
                return (
                  <label
                    key={position}
                    className={`flex min-h-11 items-start gap-3 rounded-xl border p-3 ${checked ? "" : "cursor-pointer"} ${look}`}
                  >
                    <input
                      type="radio"
                      name={`${id}-${index}`}
                      checked={chosen}
                      onChange={() => setAnswers({ ...answers, [index]: position })}
                      className="mt-1 size-4 shrink-0 accent-olive-dark"
                    />
                    <span className="min-w-0 break-words">
                      <span className="font-semibold">{LETTERS[position]}.</span> <RichText text={option} />
                      {right && (
                        <span className="block text-sm font-semibold text-good">
                          ✓ Correct answer{chosen && " (your answer)"}
                        </span>
                      )}
                      {wrong && <span className="block text-sm font-semibold text-bad">✕ Your answer</span>}
                    </span>
                  </label>
                );
              })}
            </fieldset>
            {checked && (
              <div className="mt-2 space-y-2 rounded-xl bg-sage/25 p-4 break-words">
                {answers[index] === undefined && <p className="font-semibold">You did not answer this question.</p>}
                <p>
                  <RichText text={question.explanationEn} />
                </p>
                {question.explanationUr && (
                  <p lang="ur-Latn" className="text-sm">
                    <RichText text={question.explanationUr} />
                  </p>
                )}
              </div>
            )}
          </li>
        ))}
      </ol>
      {checked ? (
        <button type="button" className="btn btn-secondary" onClick={restart}>
          Try again
        </button>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn btn-primary disabled:cursor-not-allowed disabled:opacity-60"
            disabled={answered === 0}
            onClick={check}
          >
            Check answers
          </button>
          <span className="text-sm">
            {answered} of {questions.length} answered
          </span>
        </div>
      )}
    </div>
  );
}
