import { courseName, EXAM, getStudentCourses } from "@/config/exam";
import type { TestSetup } from "@/lib/attempt";
import { daysUntilTest, karachiDate } from "@/lib/dates";
import { questionCount } from "@/lib/manifest";
import { mockShortages } from "@/lib/mock";
import { courseProgress, coverage, MIN_ANSWERS, mistakeIds } from "@/lib/progress";
import type { HistoryEntry, PartBAttempt, Plan, PlanTask, QuestionStat } from "@/lib/types";

type Data = { stats: Record<string, QuestionStat>; history: HistoryEntry[]; partB: PartBAttempt[] };

const DAY_MS = 86_400_000;
const WEAK_BELOW = 0.6;
const SHORT = 10;
const LONG = 25;
/** Reading the feedback and the sample answer. */
const MARKING_MINUTES = 10;

// Counted back from the test. Every seventh day falls on the same weekday as the test itself.
const isMockDay = (daysLeft: number) => daysLeft === 3 || (daysLeft > 0 && daysLeft % 7 === 0);
const isPartBDay = (daysLeft: number) => daysLeft >= 2 && daysLeft % 4 === 2;

const slugsOf = (programmeId: string) => getStudentCourses(programmeId).map((course) => course.slug);
const mockReady = (programmeId: string) => mockShortages(programmeId, questionCount).length === 0;

/** The weakest course below 60%, or else the least practised one. Never yesterday's, so courses take turns. */
function focusCourse(programmeId: string, stats: Data["stats"], previous: Plan | null): string | undefined {
  const last = previous?.tasks.find((task) => task.mode === "course")?.course;
  const courses = courseProgress(stats, slugsOf(programmeId))
    .filter(({ slug }) => slug !== last && questionCount(slug) > 0)
    .map(({ slug, answered, correct }) => ({
      slug,
      weak: answered >= MIN_ANSWERS && correct / answered < WEAK_BELOW,
      accuracy: answered === 0 ? 0 : correct / answered,
      covered: coverage(stats, [slug]).attempted / questionCount(slug),
    }));
  const weak = courses.filter((course) => course.weak).sort((a, b) => a.accuracy - b.accuracy);
  const rest = courses.sort((a, b) => a.covered - b.covered || a.accuracy - b.accuracy);
  return (weak[0] ?? rest[0])?.slug;
}

function chooseTasks(programmeId: string, data: Data, previous: Plan | null, daysLeft: number, now: number): PlanTask[] {
  const { stats, history } = data;
  const slugs = slugsOf(programmeId);
  if (daysLeft <= 0) return [];

  const mistakes = mistakeIds(stats, slugs).length;
  const revise: PlanTask[] = mistakes > 0 ? [{ mode: "mistakes", size: Math.min(mistakes, SHORT) }] : [];
  if (daysLeft === 1) return revise.length > 0 ? revise : [{ mode: "quick", size: SHORT }];

  const course = focusCourse(programmeId, stats, previous);
  const focus: PlanTask[] = course ? [{ mode: "course", course, size: Math.min(questionCount(course), SHORT) }] : [];
  if (history.length === 0) return [{ mode: "quick", size: SHORT }, ...focus];

  const mockIsFresh = history.some((entry) => entry.mode === "mock" && now - entry.date < 2 * DAY_MS);
  if (isMockDay(daysLeft) && !mockIsFresh && mockReady(programmeId)) return [{ mode: "mock", size: EXAM.partA.questions }];

  // Enough new questions each day to see all of them before the last day, in steps of 5.
  const { remaining } = coverage(stats, slugs);
  const pace = Math.min(Math.max(Math.ceil(remaining / (daysLeft - 1) / 5) * 5, SHORT), LONG);
  const mixed: PlanTask = remaining > 0 ? { mode: "new", size: Math.min(pace, remaining) } : { mode: "quick", size: SHORT };
  return isPartBDay(daysLeft) ? [...revise, mixed, { mode: "partB", size: 1 }] : [...revise, ...focus, mixed];
}

/** Today's tasks. They are saved, so that they stay the same until midnight in Pakistan. */
export function createPlan(programmeId: string, data: Data, previous: Plan | null, now: number = Date.now()): Plan {
  const own = previous?.programmeId === programmeId ? previous : null;
  return {
    date: karachiDate(now),
    programmeId,
    createdAt: now,
    tasks: chooseTasks(programmeId, data, own, daysUntilTest(now), now),
  };
}

/** Done means finished since the plan was made, with at least half of the questions or words written. */
export function isDone(task: PlanTask, plan: Plan, { stats, history, partB }: Data): boolean {
  if (task.mode === "partB") {
    return partB.some((entry) => entry.date >= plan.createdAt && entry.wordCount * 2 >= EXAM.partB.minWords);
  }
  const slugs = slugsOf(plan.programmeId);
  if (task.mode === "mistakes" && mistakeIds(stats, slugs).length === 0) return true;
  if (task.mode === "new" && coverage(stats, slugs).remaining === 0) return true;
  return history.some(
    (entry) =>
      entry.date >= plan.createdAt &&
      entry.programmeId === plan.programmeId &&
      entry.mode === task.mode &&
      (task.course === undefined || task.course in entry.courses) &&
      entry.score.total > 0 &&
      entry.unanswered * 2 <= entry.score.total,
  );
}

/** What to start for a task. Null for Part B, which has its own page. */
export function setupFor(task: PlanTask): TestSetup | null {
  if (task.mode === "partB") return null;
  if (task.mode === "mock") return { mode: "mock" };
  return { mode: task.mode, course: task.course, size: task.size, feedback: "each" };
}

/** Test pace: 120 minutes for 60 questions. */
export function minutesFor(task: PlanTask): number {
  if (task.mode === "partB") return EXAM.partB.minutes + MARKING_MINUTES;
  return Math.round((task.size * EXAM.partA.minutes) / EXAM.partA.questions);
}

export function describe(task: PlanTask): { title: string; reason: string; action: string } {
  const questions = `${task.size} question${task.size === 1 ? "" : "s"}`;
  const texts: Record<PlanTask["mode"], { title: string; reason: string; action: string }> = {
    mistakes: { title: `Revise ${questions} you got wrong`, reason: "Fix old mistakes first.", action: "Revise" },
    course: {
      title: `${courseName(task.course ?? "")}: ${questions}`,
      reason: "This course needs your attention most today.",
      action: "Practise",
    },
    new: { title: `${questions} you have not seen`, reason: "At this pace you see more of the bank before the test.", action: "Start" },
    quick: { title: `${questions} from all your courses`, reason: "A mixed test shows where you stand.", action: "Start" },
    standard: { title: `${questions} from all your courses`, reason: "A mixed test shows where you stand.", action: "Start" },
    weak: { title: `${questions} from your weak courses`, reason: "These courses need more practice.", action: "Start" },
    mock: { title: "Full mock, Part A", reason: "Sit it in one go, as in the real test.", action: "Start" },
    partB: { title: "Write one prompt for Part B", reason: "Write it, then read your feedback.", action: "Open Part B" },
  };
  return texts[task.mode];
}

/** The next planned mock after today, in milliseconds since 1970. Null when no more are planned. */
export function nextMock(programmeId: string, now: number = Date.now()): number | null {
  if (!mockReady(programmeId)) return null;
  const today = daysUntilTest(now);
  for (let daysLeft = today - 1; daysLeft > 0; daysLeft--) {
    if (isMockDay(daysLeft)) return now + (today - daysLeft) * DAY_MS;
  }
  return null;
}
