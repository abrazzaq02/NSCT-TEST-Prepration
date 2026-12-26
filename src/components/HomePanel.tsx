"use client";

import Link from "next/link";
import { PlanCard } from "@/components/PlanCard";
import { ResumeCard } from "@/components/ResumeCard";
import { StudentForm } from "@/components/StudentForm";
import { CORE_COURSES, EXAM, getDomainCourses, getProgramme, type Course } from "@/config/exam";
import { daysUntilTest, formatTestDate } from "@/lib/dates";
import { questionCount, totalQuestions } from "@/lib/manifest";
import type { Student } from "@/lib/types";
import { useStored } from "@/lib/useStored";

export function HomePanel() {
  const student = useStored("student");
  if (student === undefined) {
    return (
      <p role="status" className="card">
        Loading…
      </p>
    );
  }
  return student === null ? <Welcome /> : <Greeting student={student} />;
}

function Welcome() {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h1 className="text-3xl font-bold text-olive-dark sm:text-4xl">Prepare for the NSCT 2027</h1>
        <p className="text-lg">
          Practice for Pakistani computing students, with every answer explained in English and Roman
          Urdu. Free, with no login.
        </p>
        <p>
          The question bank has <strong>{totalQuestions}</strong> practice questions so far. They are
          not real HEC questions.
        </p>
        <p>
          New to a subject?{" "}
          <Link href="/theory" className="font-semibold text-olive-dark underline">
            Study the theory first
          </Link>
          . It needs no details.
        </p>
      </div>
      <section className="card space-y-5" aria-labelledby="start-heading">
        <h2 id="start-heading" className="text-xl font-bold text-olive-dark">
          Tell us about yourself
        </h2>
        <StudentForm submitLabel="Get started" />
        <p className="text-sm">Your progress is saved only in this browser.</p>
      </section>
      <p>
        Used NSCT Prep on another device?{" "}
        <Link href="/settings" className="font-semibold text-olive-dark underline">
          Restore a backup
        </Link>
      </p>
    </div>
  );
}

function Greeting({ student }: { student: Student }) {
  const domain = getDomainCourses(student.programmeId);
  const days = daysUntilTest();
  const history = useStored("history");
  const draft = useStored("draft");
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold break-words text-olive-dark">Assalam o Alaikum, {student.name}!</h1>
        <p>
          {getProgramme(student.programmeId)?.name} · {student.semester}
          {student.semester !== "Graduated / Other" && " semester"} ·{" "}
          <Link href="/settings" className="font-semibold text-olive-dark underline">
            Edit
          </Link>
        </p>
      </div>

      <ResumeCard />
      <PlanCard programmeId={student.programmeId} />

      <div className="flex flex-wrap gap-2">
        <Link href="/practice" className="btn btn-primary">
          Choose a practice test
        </Link>
        <Link href="/theory" className="btn btn-secondary">
          Study the theory
        </Link>
        <Link href="/prompt-writing" className="btn btn-secondary">
          {draft ? "Resume prompt writing (Part B)" : "Prompt writing (Part B)"}
        </Link>
        {history && history.length > 0 && (
          <Link href="/dashboard" className="btn btn-secondary">
            See your progress
          </Link>
        )}
      </div>

      <section className="card" aria-labelledby="date-heading">
        <h2 id="date-heading" className="font-bold text-olive-dark">
          Test date{EXAM.testDateTentative && " (tentative)"}
        </h2>
        <p className="mt-1">
          <span className="text-3xl font-bold text-olive-dark">
            {days > 1 ? `${days} days left` : days === 1 ? "1 day left" : days === 0 ? "Today" : "Date passed"}
          </span>
          <span className="block">{formatTestDate()}</span>
        </p>
      </section>

      <section className="card space-y-5" aria-labelledby="courses-heading">
        <div>
          <h2 id="courses-heading" className="text-xl font-bold text-olive-dark">
            Your {CORE_COURSES.length + domain.length} courses
          </h2>
          <p className="mt-1">
            This is the real number of questions written for each course so far.
          </p>
        </div>
        <CourseList title="Computing Core" share={EXAM.partA.coreShare} courses={CORE_COURSES} />
        <CourseList title="Domain Core" share={EXAM.partA.domainShare} courses={domain} />
      </section>
    </div>
  );
}

function CourseList({ title, share, courses }: { title: string; share: number; courses: Course[] }) {
  return (
    <div>
      <h3 className="font-semibold">
        {title} <span className="font-normal">({share * 100}% of Part A)</span>
      </h3>
      <ul className="mt-2 divide-y divide-sage/50">
        {courses.map((course) => {
          const count = questionCount(course.slug);
          return (
            <li key={course.slug} className="flex items-baseline justify-between gap-4 py-2">
              <span className="min-w-0">{course.name}</span>
              <span className="shrink-0 text-sm font-medium text-olive-dark">
                {count === 0 ? "None yet" : `${count} question${count === 1 ? "" : "s"}`}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
