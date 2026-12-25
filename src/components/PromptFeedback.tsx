"use client";

import { ScenarioText, StageTitle, wordAdvice } from "@/components/PromptWorkspace";
import { Bilingual } from "@/components/QuestionParts";
import { bandFor, EXAM, POINTS_PER_CHECK, RUBRIC } from "@/config/exam";
import { PRACTICE_CRITERIA, PRACTICE_MARKS, type Text } from "@/config/practice";
import { formatDay } from "@/lib/dates";
import { evaluate, feedbackFor, improve, markLimit, type MarkLimit } from "@/lib/evaluate";
import { countWords, tickId, toggleTick } from "@/lib/partB";
import type { PartBAttempt, PracticeResult, Scenario } from "@/lib/types";
import { useIsTemporary } from "@/lib/useStored";

const LIMIT_TEXT: Record<MarkLimit["reason"], (limit: number) => Text> = {
  short: (limit) => ({
    en: `Your prompt is shorter than ${EXAM.partB.minWords} words, so it cannot get more than ${limit} marks here.`,
    ur: `Aap ka prompt ${EXAM.partB.minWords} words se chota hai, is liye yahan ${limit} se zyada marks nahi mil sakte.`,
  }),
  repeated: (limit) => ({
    en: `Your prompt repeats the same words too often, so it cannot get more than ${limit} marks here.`,
    ur: `Aap ke prompt mein wohi alfaaz baar baar aate hain, is liye yahan ${limit} se zyada marks nahi mil sakte.`,
  }),
  facts: (limit) => ({
    en: `Your prompt uses very few facts from this task, so it cannot get more than ${limit} marks here. Check that you answered the right problem.`,
    ur: `Aap ke prompt mein is task ke facts bohat kam hain, is liye yahan ${limit} se zyada marks nahi mil sakte. Dekhein ke aap ne sahi problem ka jawab diya hai.`,
  }),
};

function Both({ text }: { text: Text }) {
  return (
    <>
      <span className="block">{text.en}</span>
      <span lang="ur-Latn" className="block text-sm">
        {text.ur}
      </span>
    </>
  );
}

type Props = { attempt: PartBAttempt; scenario: Scenario | undefined; onClose: () => void };

export function PromptFeedback({ attempt, scenario, onClose }: Props) {
  const notSaving = useIsTemporary();
  // Prompts from before the automatic check are checked when they are opened.
  const practice = attempt.practice ?? (scenario && evaluate(attempt.text, scenario));
  return (
    <div className="space-y-5">
      <StageTitle>{scenario?.title ?? "Your prompt"}</StageTitle>
      <p role="status" className="font-semibold text-good">
        ✓ Submitted on {formatDay(attempt.date)}.{!notSaving && " It is saved in this browser."}
      </p>
      {attempt.timedOut && <p className="font-semibold">The time ended, so your prompt was submitted automatically.</p>}

      {practice && scenario ? (
        <Evaluation attempt={attempt} practice={practice} scenario={scenario} />
      ) : (
        <>
          <p className="card">This task is no longer available, so your prompt cannot be checked.</p>
          <OwnPrompt text={attempt.text} />
        </>
      )}

      <SelfMarking attempt={attempt} />
      <button type="button" className="btn btn-primary" onClick={onClose}>
        Choose another task
      </button>
    </div>
  );
}

function OwnPrompt({ text }: { text: string }) {
  const words = countWords(text);
  return (
    <section className="card space-y-3" aria-labelledby="your-text-heading">
      <h2 id="your-text-heading" className="text-xl font-bold text-olive-dark">
        The prompt you submitted
      </h2>
      <p className="text-sm font-medium">
        {words} words, {wordAdvice(words)}
      </p>
      <p className="break-words whitespace-pre-wrap">{text || "You did not write anything."}</p>
    </section>
  );
}

type EvaluationProps = { attempt: PartBAttempt; practice: PracticeResult; scenario: Scenario };

function Evaluation({ attempt, practice, scenario }: EvaluationProps) {
  const { criteria, strengths, mistakes } = feedbackFor(practice);
  const limit = markLimit(attempt.text, scenario);
  const limited = limit !== null && practice.passed.length > 0 && criteria.reduce((sum, { score }) => sum + score, 0) > practice.total;
  const parts = improve(attempt.text, practice, scenario);
  const improvedWords = countWords(parts.map((part) => part.text).join(" "));
  const anyAdded = parts.some((part) => part.added);

  return (
    <>
      <section className="card space-y-4 border-2 border-olive" aria-labelledby="score-heading">
        <h2 id="score-heading" className="text-xl font-bold text-olive-dark">
          Practice score
        </h2>
        <p className="text-4xl font-bold text-olive-dark">
          {practice.total}/{PRACTICE_MARKS}
        </p>
        <div className="rounded-xl border border-olive p-3 text-sm">
          <p className="font-semibold">This is not an official HEC score.</p>
          <p>
            An automatic check looks for words and structure in your prompt, in English only. It cannot judge whether
            your ideas are right, so ask a teacher as well.
          </p>
        </div>
        {limited && (
          <p className="font-medium">
            <Both text={LIMIT_TEXT[limit.reason](limit.limit)} />
          </p>
        )}
        <ul className="space-y-3">
          {criteria.map(({ id, name, score, marks }) => (
            <li key={id}>
              <p className="flex justify-between gap-4">
                <span>{name}</span>
                <span className="shrink-0 font-semibold">
                  {score}/{marks}
                </span>
              </p>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-sage/40" aria-hidden="true">
                <div className="h-full rounded-full bg-olive" style={{ width: `${(score / marks) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-4" aria-labelledby="feedback-heading">
        <h2 id="feedback-heading" className="text-xl font-bold text-olive-dark">
          Detailed feedback
        </h2>
        {(["en", "ur"] as const).map((language) => (
          <div key={language} lang={language === "ur" ? "ur-Latn" : "en"} className="space-y-2">
            <h3 className="font-bold text-olive-dark">{language === "en" ? "English" : "Roman Urdu"}</h3>
            <ul className="space-y-2">
              {PRACTICE_CRITERIA.map(({ id, name, good, weak }, index) => (
                <li key={id}>
                  <strong>{name}:</strong> {(criteria[index].good ? good : weak)[language]}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="card space-y-3" aria-labelledby="strengths-heading">
        <h2 id="strengths-heading" className="text-xl font-bold text-olive-dark">
          Strengths ({strengths.length})
        </h2>
        {strengths.length === 0 ? (
          <p>The check found no strengths yet. Use the suggestions below for your next prompt.</p>
        ) : (
          <ul className="space-y-3">
            {strengths.map(({ id, strength }) => (
              <li key={id} className="border-l-4 border-good pl-3">
                <Both text={strength} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-3" aria-labelledby="mistakes-heading">
        <h2 id="mistakes-heading" className="text-xl font-bold text-olive-dark">
          Mistakes and how to fix them ({mistakes.length})
        </h2>
        {mistakes.length === 0 ? (
          <p>The check found no mistakes. Compare your ideas with the sample answer below.</p>
        ) : (
          <ul className="space-y-4">
            {mistakes.map(({ id, mistake, suggestion }) => (
              <li key={id} className="border-l-4 border-bad pl-3">
                <p className="font-semibold">{mistake.en}</p>
                <p>To improve: {suggestion.en}</p>
                <p lang="ur-Latn" className="mt-1 text-sm">
                  {mistake.ur} {suggestion.ur}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <OwnPrompt text={attempt.text} />

      <details className="card">
        <summary className="cursor-pointer text-xl font-bold text-olive-dark">Your prompt, improved</summary>
        <div className="mt-3 space-y-3">
        {anyAdded ? (
          <>
            <p className="text-sm">
              Your own words stay as they are. The marked parts were added from this task&apos;s facts to repair the
              mistakes above. {improvedWords} words
              {improvedWords > EXAM.partB.maxWords && `, so shorten it to ${EXAM.partB.maxWords} in the real test`}.
            </p>
            <div className="space-y-3">
              {parts.map((part) =>
                part.added ? (
                  <div key={part.text} className="border-l-4 border-olive bg-sage/25 p-3">
                    <p className="text-sm font-semibold text-olive-dark">+ Added</p>
                    <p className="break-words whitespace-pre-wrap">{part.text}</p>
                  </div>
                ) : (
                  <p key="own" className="break-words whitespace-pre-wrap">
                    {part.text}
                  </p>
                ),
              )}
            </div>
          </>
        ) : (
          <p>Nothing needs to be added. Compare your prompt with the sample answer below.</p>
        )}
        </div>
      </details>

      <details className="card">
        <summary className="cursor-pointer text-xl font-bold text-olive-dark">A strong sample answer</summary>
        <div className="mt-3 space-y-4">
          <p className="text-sm">
            This is one good way to write it, not the only one. {countWords(scenario.sampleAnswer)} words.
          </p>
          <p className="break-words whitespace-pre-wrap">{scenario.sampleAnswer}</p>
          <div className="space-y-3 rounded-xl bg-sage/25 p-4">
            <Bilingual title="Why it is strong" en={scenario.whyEn} ur={scenario.whyUr} />
          </div>
        </div>
      </details>
      <details className="card">
        <summary className="cursor-pointer text-xl font-bold text-olive-dark">Read the problem again</summary>
        <div className="mt-3">
          <ScenarioText scenario={scenario} />
        </div>
      </details>
    </>
  );
}

/** The Part B rubric, which the student applies. Its total never mixes with the practice score. */
function SelfMarking({ attempt }: { attempt: PartBAttempt }) {
  const { ticked = [], marks, total } = attempt;
  // Older prompts have marks but no record of the ticked lines.
  const fixed = marks !== undefined && attempt.ticked === undefined;
  return (
    <details className="card">
      <summary className="cursor-pointer text-xl font-bold text-olive-dark">
        Mark it yourself with the Part B rubric (optional)
      </summary>
      <div className="mt-3 space-y-4">
        <p>
          {fixed
            ? "These are the marks you gave this prompt."
            : `Tick a line only if you can point to it in your text. Each tick is worth ${POINTS_PER_CHECK} marks.`}
        </p>
        {RUBRIC.map(({ code, name, marks: max, checks }) => (
          <fieldset key={code} className="border-t border-sage/50 pt-3">
            <legend className="float-left mb-1 w-full font-semibold">
              {code}: {name} ({marks?.[code] ?? 0}/{max})
            </legend>
            {!fixed && (
              <div className="clear-both">
                {checks.map((check, index) => {
                  const id = tickId(code, index);
                  return (
                    <label key={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
                      <input
                        type="checkbox"
                        checked={ticked.includes(id)}
                        onChange={() => toggleTick(attempt.id, id)}
                        className="mt-0.5 size-5 shrink-0 accent-olive-dark"
                      />
                      <span>{check}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>
        ))}
        <p className="clear-both text-lg font-bold text-olive-dark" role="status">
          {total === undefined
            ? "Not self-marked yet"
            : `Self-marked: ${total}/${EXAM.partB.marks} · ${bandFor(total)}`}
        </p>
        <p className="text-sm">Self-assessed, not an HEC score.</p>
      </div>
    </details>
  );
}
