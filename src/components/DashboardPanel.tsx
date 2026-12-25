"use client";

import Link from "next/link";
import { Empty, Loading } from "@/components/Notice";
import { TaskButton } from "@/components/PlanCard";
import { ResumeCard } from "@/components/ResumeCard";
import { ScoreTrend } from "@/components/ScoreTrend";
import { StartTest } from "@/components/StartTest";
import { courseName, EXAM, getProgramme, getStudentCourses } from "@/config/exam";
import { daysUntilTest, formatDay, studyStreak } from "@/lib/dates";
import { MODE_NAMES, percent } from "@/lib/modes";
import { scoreText } from "@/lib/partB";
import { describe } from "@/lib/plan";
import { courseProgress, coverage, MIN_ANSWERS, type CourseProgress } from "@/lib/progress";
import { write } from "@/lib/storage";
import { suggestNext } from "@/lib/suggest";
import type { HistoryEntry, PartBAttempt, QuestionStat, Student } from "@/lib/types";
import { usePlan } from "@/lib/usePlan";
import { useStored } from "@/lib/useStored";

const RECENT = 5;

export function DashboardPanel() {
  const student = useStored("student");
  const stats = useStored("stats");
  const history = useStored("history");
  const partB = useStored("partB");
  if (student === undefined || stats === undefined || history === undefined || partB === undefined) return <Loading />;
  if (student === null) {
    return (
      <Empty
        title="Dashboard"
        text="First tell us your programme. Your progress will then appear here."
        href="/"
        action="Add your details"
      />
    );
  }
  return <Dashboard student={student} stats={stats ?? {}} history={history ?? []} partB={partB ?? []} />;
}

type Props = { student: Student; stats: Record<string, QuestionStat>; history: HistoryEntry[]; partB: PartBAttempt[] };

function Dashboard({ student, stats, history, partB }: Props) {
  const attempt = useStored("attempt");
  const days = daysUntilTest();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold break-words text-olive-dark sm:text-3xl">{student.name}&apos;s progress</h1>
        <p>{getProgramme(student.programmeId)?.name}</p>
        <p className="font-medium">
          {days > 0
            ? `${days} day${days === 1 ? "" : "s"} until the test`
            : days === 0
              ? "The test is today"
              : "The test date has passed"}
          {EXAM.testDateTentative && " (tentative date)"}
        </p>
      </div>
      <ResumeCard />
      {history.length === 0 ? (
        !attempt && <NewStudent programmeId={student.programmeId} />
      ) : (
        <Progress
          programmeId={student.programmeId}
          stats={stats}
          history={history}
          partB={partB}
          hideNext={Boolean(attempt)}
        />
      )}
      <PartB attempts={partB} />
    </div>
  );
}

function NewStudent({ programmeId }: { programmeId: string }) {
  return (
    <section className="card space-y-4" aria-labelledby="new-heading">
      <h2 id="new-heading" className="text-xl font-bold text-olive-dark">
        Start with one short test
      </h2>
      <p>
        You have not finished a test yet. Try 10 mixed questions, with each answer explained as you go. Your
        accuracy, streak and weak courses will then appear here.
      </p>
      <StartTest
        programmeId={programmeId}
        setup={{ mode: "quick", size: 10, feedback: "each" }}
        label="Start quick practice"
      />
    </section>
  );
}

type ProgressProps = {
  programmeId: string;
  stats: Record<string, QuestionStat>;
  history: HistoryEntry[];
  partB: PartBAttempt[];
  hideNext: boolean;
};

function Progress({ programmeId, stats, history, partB, hideNext }: ProgressProps) {
  const slugs = getStudentCourses(programmeId).map((course) => course.slug);
  const courses = courseProgress(stats, slugs);
  const answered = courses.reduce((sum, course) => sum + course.answered, 0);
  const correct = courses.reduce((sum, course) => sum + course.correct, 0);
  const { attempted, remaining } = coverage(stats, slugs);
  const streak = studyStreak([...history, ...partB].map((entry) => entry.date));
  const mocks = history.filter((entry) => entry.mode === "mock");
  const today = usePlan(programmeId);
  const planned = today?.tasks.find(({ done }) => !done)?.task;
  const next = suggestNext(programmeId, stats, history);

  const facts = [
    ["Questions attempted", attempted],
    ["Questions remaining", remaining],
    ["Accuracy", answered === 0 ? "–" : `${percent({ correct, total: answered })}%`],
    ["Study streak", `${streak} day${streak === 1 ? "" : "s"}`],
  ];

  return (
    <>
      {!hideNext && today && (
        <section className="card space-y-4 border-2 border-olive" aria-labelledby="next-heading">
          <h2 id="next-heading" className="text-xl font-bold text-olive-dark">
            What to do next
          </h2>
          {planned ? (
            <>
              <p>
                From today&apos;s plan: <strong>{describe(planned).title}</strong>. {describe(planned).reason}
              </p>
              <div className="flex flex-wrap gap-2">
                <TaskButton programmeId={programmeId} task={planned} label={describe(planned).action} />
                <Link href="/" className="btn btn-secondary">
                  See the whole plan
                </Link>
              </div>
            </>
          ) : (
            <>
              <p>{next.text}</p>
              <StartTest programmeId={programmeId} setup={next.setup} label={next.label} />
            </>
          )}
        </section>
      )}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label} className="card flex flex-col justify-between gap-1 !p-4">
            <dt className="text-sm">{label}</dt>
            <dd className="text-2xl font-bold text-olive-dark">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="card space-y-3" aria-labelledby="trend-heading">
        <h2 id="trend-heading" className="text-xl font-bold text-olive-dark">
          Part A mock scores
        </h2>
        {mocks.length === 0 ? (
          <p>Your scores will appear here after your first full mock.</p>
        ) : (
          <ScoreTrend mocks={mocks} />
        )}
      </section>

      <Courses courses={courses} />
      <Recent history={history} />
    </>
  );
}

function Courses({ courses }: { courses: CourseProgress[] }) {
  const accuracy = ({ correct, answered }: CourseProgress) => correct / answered;
  const ranked = courses
    .filter((course) => course.answered >= MIN_ANSWERS)
    .sort((a, b) => accuracy(b) - accuracy(a));
  const strongest = ranked[0];
  const weakest = ranked.at(-1);
  const differ = strongest && weakest && accuracy(strongest) > accuracy(weakest);

  return (
    <section className="card space-y-4" aria-labelledby="courses-heading">
      <h2 id="courses-heading" className="text-xl font-bold text-olive-dark">
        Accuracy by course
      </h2>
      {differ ? (
        <p>
          Strongest: <strong>{courseName(strongest.slug)}</strong>. Weakest: <strong>{courseName(weakest.slug)}</strong>.
        </p>
      ) : (
        <p>Your strongest and weakest courses appear after {MIN_ANSWERS} answers in two or more courses.</p>
      )}
      <ul className="space-y-3">
        {courses.map((course) => {
          const enough = course.answered >= MIN_ANSWERS;
          const value = percent({ correct: course.correct, total: course.answered });
          return (
            <li key={course.slug}>
              <p className="flex justify-between gap-4 text-sm">
                <span className="min-w-0">{courseName(course.slug)}</span>
                <span className="shrink-0 font-medium">
                  {enough
                    ? `${value}% (${course.correct}/${course.answered})`
                    : `${course.answered} of ${MIN_ANSWERS} answers`}
                </span>
              </p>
              {enough && (
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-sage/40" aria-hidden="true">
                  <div className="h-full rounded-full bg-olive" style={{ width: `${value}%` }} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Always separate from Part A scores. */
function PartB({ attempts }: { attempts: PartBAttempt[] }) {
  return (
    <section className="card space-y-3" aria-labelledby="part-b-heading">
      <h2 id="part-b-heading" className="text-xl font-bold text-olive-dark">
        Part B prompt writing
      </h2>
      {attempts.length === 0 ? (
        <p>You have not finished a prompt yet.</p>
      ) : (
        <>
          <p className="text-sm">For practice only. These are not HEC scores.</p>
          <ul className="divide-y divide-sage/50">
            {attempts
              .slice(-RECENT)
              .reverse()
              .map((entry) => (
                <li key={entry.id} className="flex justify-between gap-4 py-2">
                  <span>{formatDay(entry.date)}</span>
                  <span className="text-right font-semibold">
                    {scoreText(entry)}
                  </span>
                </li>
              ))}
          </ul>
        </>
      )}
      <Link href="/prompt-writing" className="btn btn-secondary">
        {attempts.length === 0 ? "Try Part B" : "Open Part B"}
      </Link>
    </section>
  );
}

function Recent({ history }: { history: HistoryEntry[] }) {
  return (
    <section className="card space-y-2" aria-labelledby="recent-heading">
      <h2 id="recent-heading" className="text-xl font-bold text-olive-dark">
        Recent attempts
      </h2>
      <ul className="divide-y divide-sage/50">
        {history
          .slice(-RECENT)
          .reverse()
          .map((entry) => (
            <li key={entry.id} className="flex items-center justify-between gap-4 py-2">
              <span>
                <span className="block font-semibold">{MODE_NAMES[entry.mode]}</span>
                <span className="text-sm">
                  {formatDay(entry.date)} · {entry.score.correct}/{entry.score.total} ({percent(entry.score)}%)
                </span>
              </span>
              <Link
                href="/result"
                className="btn btn-secondary shrink-0"
                aria-label={`Review ${MODE_NAMES[entry.mode]}, ${formatDay(entry.date)}`}
                onClick={() => write("viewing", entry.id)}
              >
                Review
              </Link>
            </li>
          ))}
      </ul>
    </section>
  );
}
