"use client";

import Link from "next/link";
import { StartTest } from "@/components/StartTest";
import { courseName, getStudentCourses } from "@/config/exam";
import { questionCount } from "@/lib/manifest";
import { read, write } from "@/lib/storage";
import type { TheoryRecord } from "@/lib/types";
import { useStored } from "@/lib/useStored";

const TEST_SIZE = 10;

/** Changes what is saved for one page of the notes and keeps the rest. */
export function saveTheory(id: string, change: TheoryRecord) {
  const all = read("theory") ?? {};
  write("theory", { ...all, [id]: { ...all[id], ...change } });
}

/** "✓ Read" and the last quiz score of one page. Empty until there is something to show. */
export function TheoryStatus({ id }: { id: string }) {
  const record = useStored("theory")?.[id];
  const parts = [
    record?.read && "✓ Read",
    record?.score && `Quiz ${record.score.correct}/${record.score.total}`,
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return <span className="shrink-0 text-sm font-semibold text-good">{parts.join(" · ")}</span>;
}

export function ReadCount({ ids }: { ids: string[] }) {
  const saved = useStored("theory");
  const count = ids.filter((id) => saved?.[id]?.read).length;
  return (
    <span>
      {ids.length} chapters{count > 0 && ` · ${count} read`}
    </span>
  );
}

export function ContinueReading({ chapters }: { chapters: { id: string; title: string }[] }) {
  const saved = useStored("theory");
  const done = chapters.filter(({ id }) => saved?.[id]?.read).length;
  const next = chapters.find(({ id }) => !saved?.[id]?.read);
  return (
    <div className="space-y-3">
      <p>
        {done} of {chapters.length} chapters read
      </p>
      {next ? (
        <Link href={`/theory/${next.id}`} className="btn btn-primary">
          {done > 0 ? "Continue" : "Start"}: {next.title}
        </Link>
      ) : (
        <p className="font-semibold text-good">✓ You have read every chapter. Now take the book test.</p>
      )}
    </div>
  );
}

export function MarkAsRead({ id }: { id: string }) {
  const done = useStored("theory")?.[id]?.read === true;
  return (
    <button
      type="button"
      aria-pressed={done}
      className={`btn ${done ? "btn-secondary" : "btn-primary"}`}
      onClick={() => saveTheory(id, { read: !done })}
    >
      {done ? "✓ Read" : "Mark as read"}
    </button>
  );
}

/** Starts a test from the question bank on the courses that match a book. */
export function PractiseCourses({ courses }: { courses: string[] }) {
  const student = useStored("student");
  if (!student) return null;
  const own = getStudentCourses(student.programmeId).map((course) => course.slug);
  const matching = courses.filter((slug) => own.includes(slug) && questionCount(slug) > 0);
  if (matching.length === 0) return null;
  return (
    <section className="card space-y-3" aria-labelledby="practise-heading">
      <h2 id="practise-heading" className="text-xl font-bold text-olive-dark">
        Practise with the question bank
      </h2>
      <p>You see the answer after each question. The result counts on your dashboard.</p>
      <div className="flex flex-wrap gap-2">
        {matching.map((slug) => {
          const size = Math.min(questionCount(slug), TEST_SIZE);
          return (
            <StartTest
              key={slug}
              programmeId={student.programmeId}
              setup={{ mode: "course", course: slug, size, feedback: "each" }}
              label={`${courseName(slug)}: ${size} questions`}
              description={`Practise ${courseName(slug)}: ${size} questions`}
              className="btn-secondary"
            />
          );
        })}
      </div>
    </section>
  );
}
