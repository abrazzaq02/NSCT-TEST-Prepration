"use client";

import Link from "next/link";
import { useState } from "react";
import { Empty, LoadFailed, Loading } from "@/components/Notice";
import { AnsweredOptions, Explanation, QuestionText } from "@/components/QuestionParts";
import { StartTest } from "@/components/StartTest";
import { courseName, EXAM, getStudentCourses, type Level } from "@/config/exam";
import { formatDay } from "@/lib/dates";
import { MODE_NAMES, percent } from "@/lib/modes";
import type { QuestionMap } from "@/lib/questions";
import { FULL_ANSWERS_KEPT } from "@/lib/storage";
import type { AttemptQuestion, HistoryEntry, Score } from "@/lib/types";
import { useQuestions } from "@/lib/useQuestions";
import { useStored } from "@/lib/useStored";

const LEVELS = Object.keys(EXAM.partA.levelShare) as Level[];

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return [hours && `${hours} h`, (hours || minutes) && `${minutes} min`, !hours && `${seconds % 60} s`]
    .filter(Boolean)
    .join(" ");
}

export function ResultPanel() {
  const history = useStored("history");
  const viewing = useStored("viewing");
  if (history === undefined || viewing === undefined) return <Loading />;
  const entry = history?.find((item) => item.id === viewing) ?? history?.at(-1);
  if (!entry) {
    return (
      <Empty
        title="No results yet"
        text="Finish a practice test and your score will appear here."
        href="/practice"
        action="Go to Practice"
      />
    );
  }
  // The key resets the filter when another test is finished.
  return <Result key={entry.id} entry={entry} />;
}

function Result({ entry }: { entry: HistoryEntry }) {
  const student = useStored("student");
  const attemptCourses = Object.entries(entry.courses).sort(
    ([, a], [, b]) => a.correct / a.total - b.correct / b.total || b.total - b.correct - (a.total - a.correct),
  );
  const programmeId = student?.programmeId ?? entry.programmeId;
  const current = getStudentCourses(programmeId).map((course) => course.slug);
  const weakest = attemptCourses
    .filter(([slug, score]) => score.correct < score.total && current.includes(slug))
    .slice(0, 3);
  const levels = LEVELS.flatMap((level) => {
    const score = entry.levels[level];
    return score ? [[level, score] as const] : [];
  });

  const facts = [
    ["Correct", entry.score.correct],
    ["Incorrect", entry.score.total - entry.score.correct - entry.unanswered],
    ["Unanswered", entry.unanswered],
    ["Time used", formatDuration(entry.timeUsedSeconds)],
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-olive-dark sm:text-3xl">Your result</h1>
        <p>
          {MODE_NAMES[entry.mode]} · {formatDay(entry.date)}
        </p>
        {entry.timedOut && (
          <p className="mt-2 font-semibold">The time ended, so this test was submitted automatically.</p>
        )}
      </div>

      <section className="card space-y-4" aria-label="Score">
        <p>
          <span className="text-4xl font-bold text-olive-dark">
            {entry.score.correct} / {entry.score.total}
          </span>{" "}
          <span className="text-xl font-semibold">({percent(entry.score)}%)</span>
        </p>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm">{label}</dt>
              <dd className="text-lg font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <Bars
          title="By section"
          rows={[
            ["Section I, Computing Core", entry.core] as const,
            ["Section II, Domain Core", entry.domain] as const,
          ].filter(([, score]) => score.total > 0)}
        />
      </section>

      <section className="card space-y-3" aria-labelledby="weak-heading">
        <h2 id="weak-heading" className="text-xl font-bold text-olive-dark">
          Weakest courses in this test
        </h2>
        {weakest.length === 0 ? (
          <p>None. You answered every question correctly.</p>
        ) : (
          <ul className="divide-y divide-sage/50">
            {weakest.map(([slug, score]) => (
              <li key={slug} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span>
                  <span className="font-semibold">{courseName(slug)}</span>
                  <span className="block text-sm">
                    {score.correct} of {score.total} correct
                  </span>
                </span>
                <StartTest
                  programmeId={programmeId}
                  setup={{ mode: "course", course: slug, size: 10, feedback: "each" }}
                  label="Practise"
                  description={`Practise ${courseName(slug)}`}
                  className="btn-secondary"
                />
              </li>
            ))}
          </ul>
        )}
        <Link href="/practice" className="btn btn-primary">
          New test
        </Link>
      </section>

      <section className="card space-y-6" aria-label="Details">
        <Bars title="By course" rows={attemptCourses.map(([slug, score]) => [courseName(slug), score] as const)} />
        <Bars title="By cognitive level" rows={levels} />
      </section>

      {entry.questions ? (
        <Review items={entry.questions} />
      ) : (
        <p className="card">Full answers are kept only for your latest {FULL_ANSWERS_KEPT} attempts.</p>
      )}
    </div>
  );
}

function Bars({ title, rows }: { title: string; rows: (readonly [string, Score])[] }) {
  return (
    <div>
      <h2 className="font-bold text-olive-dark">{title}</h2>
      <ul className="mt-2 space-y-3">
        {rows.map(([label, score]) => (
          <li key={label}>
            <p className="flex justify-between gap-4 text-sm">
              <span className="min-w-0">{label}</span>
              <span className="shrink-0 font-medium">
                {score.correct}/{score.total} ({percent(score)}%)
              </span>
            </p>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-sage/40" aria-hidden="true">
              <div className="h-full rounded-full bg-olive" style={{ width: `${percent(score)}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

const FILTERS = ["All", "Incorrect", "Unanswered", "Marked"] as const;
type Filter = (typeof FILTERS)[number];

function matches(filter: Filter, item: AttemptQuestion, questions: QuestionMap): boolean {
  const question = questions.get(item.id);
  if (filter === "Incorrect") {
    return item.selected !== null && question !== undefined && item.selected !== question.correctIndex;
  }
  if (filter === "Unanswered") return item.selected === null;
  if (filter === "Marked") return item.marked;
  return true;
}

function Review({ items }: { items: AttemptQuestion[] }) {
  const [filter, setFilter] = useState<Filter>("All");
  const { questions, failed, retry } = useQuestions(items.map((item) => item.course));
  if (failed) return <LoadFailed onRetry={retry} />;
  if (!questions) return <Loading text="Loading answers…" />;

  const shown = items.map((item, index) => ({ item, index })).filter(({ item }) => matches(filter, item, questions));

  return (
    <section className="space-y-4" aria-labelledby="review-heading">
      <h2 id="review-heading" className="text-xl font-bold text-olive-dark">
        Answer review
      </h2>
      <div role="group" aria-label="Filter questions" className="flex flex-wrap gap-2">
        {FILTERS.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={filter === name}
            onClick={() => setFilter(name)}
            className={`min-h-11 cursor-pointer rounded-xl border border-olive-dark px-3 text-sm font-semibold ${
              filter === name ? "bg-olive-dark text-card" : "bg-card text-olive-dark"
            }`}
          >
            {name} ({items.filter((item) => matches(name, item, questions)).length})
          </button>
        ))}
      </div>
      {shown.length === 0 && <p className="card">No questions here.</p>}
      <ol className="space-y-4">
        {shown.map(({ item, index }) => {
          const question = questions.get(item.id);
          return (
            <li key={item.id} className="card space-y-4">
              <p className="text-sm">
                <strong>Question {index + 1}</strong> · {courseName(item.course)}
                {question && ` · ${question.topic} · ${question.level}`}
                {item.marked && " · ⚑ Marked"}
              </p>
              {question ? (
                <>
                  <QuestionText question={question} />
                  {item.selected === null && <p className="font-semibold">– You did not answer this question.</p>}
                  <AnsweredOptions question={question} item={item} />
                  <Explanation question={question} />
                </>
              ) : (
                <p>This question is no longer in the question bank.</p>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
