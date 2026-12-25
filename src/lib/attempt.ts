import { EXAM, getStudentCourses, isCore, type Level } from "@/config/exam";
import { questionCount } from "@/lib/manifest";
import { buildMock } from "@/lib/mock";
import { mistakeIds, weakCourses } from "@/lib/progress";
import { loadQuestions, type QuestionMap } from "@/lib/questions";
import { pickQuestions, toAttemptQuestions } from "@/lib/select";
import { read, write } from "@/lib/storage";
import type {
  AttemptQuestion,
  CurrentAttempt,
  HistoryEntry,
  Mode,
  QuestionStat,
  Score,
} from "@/lib/types";

/** When a timed test ends, in milliseconds since 1970. Null for untimed tests. */
export function endTime(attempt: CurrentAttempt): number | null {
  return attempt.timeAllowedSeconds === null ? null : attempt.startedAt + attempt.timeAllowedSeconds * 1000;
}

export function isExpired(attempt: CurrentAttempt, now: number = Date.now()): boolean {
  const end = endTime(attempt);
  return end !== null && now >= end;
}

export type PracticeSetup = {
  mode: Exclude<Mode, "mock">;
  /** Only for course practice. */
  course?: string;
  size: number;
  feedback: CurrentAttempt["feedback"];
};

export type TestSetup = PracticeSetup | { mode: "mock" };

export type StartResult = { ok: true } | { ok: false; error: string };

const LOAD_ERROR = "The questions could not be loaded. Check your connection and try again.";

/** Creates and saves a new test. Replaces any unfinished one. */
export async function startTest(programmeId: string, setup: TestSetup): Promise<StartResult> {
  try {
    // A test whose time has ended is scored, never thrown away.
    await submitIfExpired();
    const result = await (setup.mode === "mock" ? chooseMock(programmeId) : choosePractice(programmeId, setup));
    if (!Array.isArray(result)) return { ok: false, error: result.error };
    const mock = setup.mode === "mock";
    write("attempt", {
      // Not crypto.randomUUID, which is missing on plain http pages.
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
      mode: setup.mode,
      programmeId,
      feedback: mock ? "end" : setup.feedback,
      questions: result,
      startedAt: Date.now(),
      timeAllowedSeconds: mock ? EXAM.partA.minutes * 60 : null,
      activeSeconds: 0,
      position: 0,
    });
    return { ok: true };
  } catch {
    return { ok: false, error: LOAD_ERROR };
  }
}

type Chosen = AttemptQuestion[] | { error: string };

function loadCourses(slugs: string[]): Promise<QuestionMap> {
  return loadQuestions(slugs.filter((slug) => questionCount(slug) > 0));
}

async function chooseMock(programmeId: string): Promise<Chosen> {
  const bank = await loadCourses(getStudentCourses(programmeId).map((course) => course.slug));
  return (
    buildMock(programmeId, [...bank.values()], read("stats") ?? {}) ?? {
      error: "Some courses do not have enough questions for a mock.",
    }
  );
}

async function choosePractice(programmeId: string, setup: PracticeSetup): Promise<Chosen> {
  const stats = read("stats") ?? {};
  let slugs = getStudentCourses(programmeId).map((course) => course.slug);
  if (setup.mode === "course") slugs = slugs.filter((slug) => slug === setup.course);
  if (setup.mode === "weak") slugs = weakCourses(stats, slugs);

  const bank = await loadCourses(slugs);
  let candidates = [...bank.values()];
  if (setup.mode === "mistakes") {
    const mistakes = new Set(mistakeIds(stats, slugs));
    candidates = candidates.filter((question) => mistakes.has(question.id));
  }
  if (setup.mode === "new") candidates = candidates.filter((question) => !stats[question.id]);

  const questions = toAttemptQuestions(pickQuestions(candidates, setup.size, stats));
  return questions.length > 0 ? questions : { error: "There are no questions for this choice right now." };
}

const addTo = (score: Score | undefined, correct: boolean): Score => ({
  correct: (score?.correct ?? 0) + (correct ? 1 : 0),
  total: (score?.total ?? 0) + 1,
});

/** Scores by original option index, so the shuffled order never matters. */
export function scoreAttempt(attempt: CurrentAttempt, bank: QuestionMap, now: number): HistoryEntry {
  const none: Score = { correct: 0, total: 0 };
  let [score, core, domain] = [none, none, none];
  const courses: Record<string, Score> = {};
  const levels: Partial<Record<Level, Score>> = {};

  for (const item of attempt.questions) {
    const question = bank.get(item.id);
    if (!question) continue;
    const correct = item.selected === question.correctIndex;
    score = addTo(score, correct);
    if (isCore(item.course)) core = addTo(core, correct);
    else domain = addTo(domain, correct);
    courses[item.course] = addTo(courses[item.course], correct);
    levels[question.level] = addTo(levels[question.level], correct);
  }

  return {
    id: attempt.id,
    date: now,
    mode: attempt.mode,
    programmeId: attempt.programmeId,
    score,
    unanswered: attempt.questions.filter((item) => item.selected === null).length,
    core,
    domain,
    courses,
    levels,
    // The clock of a timed test never stops, even when the page is closed.
    timeUsedSeconds: Math.max(
      Math.round(attempt.timeAllowedSeconds === null ? attempt.activeSeconds : (now - attempt.startedAt) / 1000),
      0,
    ),
    timedOut: isExpired(attempt, now),
    questions: attempt.questions,
  };
}

export function updateStats(
  stats: Record<string, QuestionStat>,
  attempt: CurrentAttempt,
  bank: QuestionMap,
  now: number,
): Record<string, QuestionStat> {
  const updated = { ...stats };
  for (const item of attempt.questions) {
    const old = updated[item.id];
    const answered = item.selected !== null;
    const correct = answered && item.selected === bank.get(item.id)?.correctIndex;
    updated[item.id] = {
      seen: (old?.seen ?? 0) + 1,
      answered: (old?.answered ?? 0) + (answered ? 1 : 0),
      correct: (old?.correct ?? 0) + (correct ? 1 : 0),
      last: correct ? "correct" : answered ? "incorrect" : "unanswered",
      lastSeen: now,
    };
  }
  return updated;
}

/** Scores the saved test once. A second call does nothing. */
export function submitTest(attemptId: string, bank: QuestionMap): void {
  const attempt = read("attempt");
  if (!attempt || attempt.id !== attemptId) return;
  const history = read("history") ?? [];
  if (!history.some((entry) => entry.id === attempt.id)) {
    const now = Math.min(Date.now(), endTime(attempt) ?? Infinity);
    write("stats", updateStats(read("stats") ?? {}, attempt, bank, now));
    write("history", [...history, scoreAttempt(attempt, bank, now)]);
  }
  write("attempt", null);
  write("viewing", null);
}

/** Scores the saved test if its time ended while the site was closed. */
export async function submitIfExpired(): Promise<void> {
  const attempt = read("attempt");
  if (!attempt || !isExpired(attempt)) return;
  submitTest(attempt.id, await loadCourses([...new Set(attempt.questions.map((item) => item.course))]));
}
