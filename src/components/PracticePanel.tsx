"use client";

import { useState } from "react";
import { Empty, Loading } from "@/components/Notice";
import { ResumeCard } from "@/components/ResumeCard";
import { StartTest } from "@/components/StartTest";
import { courseName, EXAM, getStudentCourses } from "@/config/exam";
import type { PracticeSetup } from "@/lib/attempt";
import { questionCount } from "@/lib/manifest";
import { mockShortages } from "@/lib/mock";
import { MODE_NAMES } from "@/lib/modes";
import { MIN_ANSWERS, mistakeIds, weakCourses } from "@/lib/progress";
import { courseOf } from "@/lib/questions";
import type { QuestionStat, Student } from "@/lib/types";
import { useStored } from "@/lib/useStored";

type PracticeMode = PracticeSetup["mode"];

const FIXED_SIZE: Partial<Record<PracticeMode, number>> = { quick: 10, standard: 25 };
const SIZES = [10, 25];

export function PracticePanel() {
  const student = useStored("student");
  const stats = useStored("stats");
  if (student === undefined || stats === undefined) return <Loading />;
  if (student === null) {
    return (
      <Empty
        title="Practice"
        text="First tell us your programme, so we can choose the right courses."
        href="/"
        action="Add your details"
      />
    );
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-olive-dark sm:text-3xl">Practice</h1>
      <ResumeCard />
      <Chooser student={student} stats={stats ?? {}} />
      <Mock programmeId={student.programmeId} />
    </div>
  );
}

function Chooser({ student, stats }: { student: Student; stats: Record<string, QuestionStat> }) {
  const [mode, setMode] = useState<PracticeMode>("quick");
  const [chosenCourse, setCourse] = useState("");
  const [chosenSize, setSize] = useState(10);
  const [feedback, setFeedback] = useState<PracticeSetup["feedback"]>("each");

  const courses = getStudentCourses(student.programmeId);
  const slugs = courses.map((course) => course.slug);
  const countIn = (list: string[]) => list.reduce((sum, slug) => sum + questionCount(slug), 0);
  const seenCount = Object.keys(stats).filter((id) => slugs.includes(courseOf(id))).length;
  const weak = weakCourses(stats, slugs);
  const course = slugs.includes(chosenCourse) ? chosenCourse : "";

  const total = countIn(slugs);
  const available: Record<PracticeMode, number> = {
    quick: total,
    standard: total,
    course: course ? countIn([course]) : total,
    weak: countIn(weak),
    mistakes: mistakeIds(stats, slugs).length,
    new: Math.max(total - seenCount, 0),
  };
  const modes: { id: PracticeMode; text: string }[] = [
    { id: "quick", text: "10 questions from all your courses" },
    { id: "standard", text: "25 questions from all your courses" },
    { id: "course", text: "10 or 25 questions from one course" },
    {
      id: "weak",
      text: weak.length
        ? weak.map(courseName).join(", ")
        : `Opens after ${MIN_ANSWERS} answers in a course, with at least one wrong`,
    },
    {
      id: "mistakes",
      text: available.mistakes
        ? `${available.mistakes} to revise`
        : "Questions you last answered incorrectly. You have none now",
    },
    {
      id: "new",
      text: available.new ? `${available.new} you have never seen` : "You have seen every question so far",
    },
  ];

  const size = FIXED_SIZE[mode] ?? chosenSize;
  const needsCourse = mode === "course" && course === "";
  const count = available[mode];

  return (
    <div className="card space-y-6">
      <fieldset>
        <legend className="mb-2 text-xl font-bold text-olive-dark">Choose a mode</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {modes.map(({ id, text }) => (
            <label
              key={id}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-olive bg-white p-3 has-checked:bg-sage/40 has-disabled:cursor-not-allowed has-disabled:border-dashed has-disabled:bg-cream"
            >
              <input
                type="radio"
                name="mode"
                checked={mode === id}
                disabled={available[id] === 0}
                onChange={() => setMode(id)}
                className="mt-1 size-4 shrink-0 accent-olive-dark"
              />
              <span>
                <span className="block font-semibold">{MODE_NAMES[id]}</span>
                <span className="block text-sm">{text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {mode === "course" && (
        <div>
          <label htmlFor="course" className="mb-1 block font-semibold">
            Course
          </label>
          <select id="course" className="field" value={course} onChange={(event) => setCourse(event.target.value)}>
            <option value="" disabled>
              Choose a course
            </option>
            {courses.map(({ slug, name }) => (
              <option key={slug} value={slug} disabled={questionCount(slug) === 0}>
                {name} ({questionCount(slug) || "none yet"})
              </option>
            ))}
          </select>
        </div>
      )}

      {FIXED_SIZE[mode] === undefined && (
        <Choice
          legend="Number of questions"
          name="size"
          options={SIZES.map((value) => ({ value, label: String(value) }))}
          value={chosenSize}
          onChange={setSize}
        />
      )}

      <Choice
        legend="Show answers"
        name="feedback"
        options={[
          { value: "each" as const, label: "After each question" },
          { value: "end" as const, label: "At the end" },
        ]}
        value={feedback}
        onChange={setFeedback}
      />

      {count === 0 ? (
        <p className="font-medium">There are no questions for this choice right now.</p>
      ) : (
        !needsCourse &&
        count < size && (
          <p className="font-medium">
            Only {count} question{count === 1 ? " is" : "s are"} available, so this test will have {count}, not{" "}
            {size}.
          </p>
        )
      )}
      {needsCourse && <p>Choose a course to start.</p>}
      <StartTest
        programmeId={student.programmeId}
        setup={{ mode, course: course || undefined, size, feedback }}
        label="Start test"
        disabled={needsCourse || count === 0}
      />
    </div>
  );
}

function Mock({ programmeId }: { programmeId: string }) {
  const shortages = mockShortages(programmeId, questionCount);
  return (
    <section className="card space-y-4" aria-labelledby="mock-heading">
      <h2 id="mock-heading" className="text-xl font-bold text-olive-dark">
        {MODE_NAMES.mock}
      </h2>
      <p>
        <strong>
          {EXAM.partA.questions} questions in {EXAM.partA.minutes} minutes
        </strong>
        , with the same course and section weights as Part A of the test.
      </p>
      <ul className="list-disc space-y-1 pl-5">
        <li>There is no negative marking, and a calculator is not allowed.</li>
        <li>Answers are shown only after you submit.</li>
        <li>The clock keeps running if you close the page. At zero, the test is submitted for you.</li>
      </ul>
      {shortages.length > 0 && (
        <div>
          <p className="font-medium">The mock is not ready for your programme. These courses need more questions:</p>
          <ul className="mt-1 list-disc pl-5">
            {shortages.map(({ slug, name, have, need }) => (
              <li key={slug}>
                {name}: has {have}, needs {need}
              </li>
            ))}
          </ul>
        </div>
      )}
      <StartTest
        programmeId={programmeId}
        setup={{ mode: "mock" }}
        label="Start full mock"
        disabled={shortages.length > 0}
      />
    </section>
  );
}

type ChoiceProps<T> = {
  legend: string;
  name: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

function Choice<T extends string | number>({ legend, name, options, value, onChange }: ChoiceProps<T>) {
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-olive bg-white px-4 has-checked:bg-sage/40 has-checked:font-semibold"
          >
            <input
              type="radio"
              name={name}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="size-4 accent-olive-dark"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
