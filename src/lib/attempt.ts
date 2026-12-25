import { getStudentCourses, isCore, type Level } from "@/config/exam";
import { questionCount } from "@/lib/manifest";
import { mistakeIds, weakCourses } from "@/lib/progress";
import { loadQuestions, type QuestionMap } from "@/lib/questions";
import { pickQuestions, toAttemptQuestions } from "@/lib/select";
import { read, write } from "@/lib/storage";
import type { CurrentAttempt, HistoryEntry, Mode, QuestionStat, Score } from "@/lib/types";

export type TestSetup = {
  mode: Exclude<Mode, "mock">;
  /** Only for course practice. */
  course?: string;
  size: number;
  feedback: CurrentAttempt["feedback"];
};

export type StartResult = { ok: true } | { ok: false; error: string };

/** Creates and saves a new test. Replaces any unfinished one. */
export async function startTest(programmeId: string, setup: TestSetup): Promise<StartResult> {
  const stats = read("stats") ?? {};
  let slugs = getStudentCourses(programmeId).map((course) => course.slug);
  if (setup.mode === "course") slugs = slugs.filter((slug) => slug === setup.course);
  if (setup.mode === "weak") slugs = weakCourses(stats, slugs);

  let bank: QuestionMap;
  try {
    bank = await loadQuestions(slugs.filter((slug) => questionCount(slug) > 0));
  } catch {
    return { ok: false, error: "The questions could not be loaded. Check your connection and try again." };
  }

  let candidates = [...bank.values()];
  if (setup.mode === "mistakes") {
    const mistakes = new Set(mistakeIds(stats, slugs));
    candidates = candidates.filter((question) => mistakes.has(question.id));
  }
  if (setup.mode === "new") candidates = candidates.filter((question) => !stats[question.id]);

  const questions = toAttemptQuestions(pickQuestions(candidates, setup.size, stats));
  if (questions.length === 0) {
    return { ok: false, error: "There are no questions for this choice right now." };
  }
  write("attempt", {
    // Not crypto.randomUUID, which is missing on plain http pages.
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    mode: setup.mode,
    programmeId,
    feedback: setup.feedback,
    questions,
    startedAt: Date.now(),
    timeAllowedSeconds: null,
    activeSeconds: 0,
    position: 0,
  });
  return { ok: true };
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
    timeUsedSeconds: Math.round(attempt.activeSeconds),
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
    const now = Date.now();
    write("stats", updateStats(read("stats") ?? {}, attempt, bank, now));
    write("history", [...history, scoreAttempt(attempt, bank, now)]);
  }
  write("attempt", null);
}
