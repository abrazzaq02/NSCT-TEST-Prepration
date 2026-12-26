import type { CriterionCode, Level } from "@/config/exam";

export const SEMESTERS = ["7th", "8th", "Graduated / Other"] as const;
export type Semester = (typeof SEMESTERS)[number];

export type Student = { name: string; programmeId: string; semester: Semester };

export const MODES = ["quick", "standard", "course", "weak", "mistakes", "new", "mock"] as const;
export type Mode = (typeof MODES)[number];

export type Question = {
  id: string;
  topic: string;
  question: string;
  code: string | null;
  codeLanguage: string | null;
  options: string[];
  correctIndex: number;
  level: Level;
  difficulty: "Easy" | "Medium" | "Hard";
  explanationEn: string;
  explanationUr: string;
  reviewed: boolean;
};

export type AttemptQuestion = {
  id: string;
  course: string;
  /** Original option indexes in the order the student sees them. */
  optionOrder: number[];
  /** Original index of the chosen option, never its position on screen. */
  selected: number | null;
  marked: boolean;
  /** True once the answer has been shown, after which it cannot change. */
  revealed: boolean;
};

export type CurrentAttempt = {
  id: string;
  mode: Mode;
  programmeId: string;
  feedback: "each" | "end";
  questions: AttemptQuestion[];
  /** Milliseconds since 1970. */
  startedAt: number;
  /** null means untimed. */
  timeAllowedSeconds: number | null;
  /** Time spent with the test open. Used for untimed tests, which may be left for days. */
  activeSeconds: number;
  /** Index of the question on screen. */
  position: number;
};

export type Score = { correct: number; total: number };

export type HistoryEntry = {
  id: string;
  date: number;
  mode: Mode;
  programmeId: string;
  score: Score;
  unanswered: number;
  core: Score;
  domain: Score;
  courses: Record<string, Score>;
  levels: Partial<Record<Level, Score>>;
  timeUsedSeconds: number;
  /** True when the time ran out and the test was submitted automatically. */
  timedOut?: boolean;
  /** Full answers. Kept only for the latest attempts. */
  questions?: AttemptQuestion[];
};

export type QuestionStat = {
  seen: number;
  answered: number;
  correct: number;
  last: "correct" | "incorrect" | "unanswered";
  lastSeen: number;
};

export type Scenario = {
  id: string;
  title: string;
  situation: string;
  details: string[];
  constraints: string[];
  task: string;
  /** Shown only after self-marking. */
  missing: string[];
  sampleAnswer: string;
  whyEn: string;
  whyUr: string;
};

/** A Part B answer that is being written or marked. */
export type Draft = {
  id: string;
  scenarioId: string;
  text: string;
  startedAt: number;
  /** null while the student is still writing. */
  submittedAt: number | null;
  /** Ticked checklist lines, such as "C1-0". Only in drafts from before the automatic check. */
  ticked: string[];
};

/** Result of the automatic practice check. It is never an HEC score. */
export type PracticeResult = {
  /** Ids of the checks that the prompt passed. */
  passed: string[];
  total: number;
};

export type PartBAttempt = {
  id: string;
  date: number;
  scenarioId: string;
  text: string;
  wordCount: number;
  /** True when the time ran out and the prompt was submitted automatically. */
  timedOut?: boolean;
  /** Missing in prompts from before the automatic check. */
  practice?: PracticeResult;
  /** The student's own marking, which is optional: ticked lines, marks per criterion and their sum. */
  ticked?: string[];
  marks?: Record<CriterionCode, number>;
  total?: number;
};

/** One line of the daily plan. `size` is the number of questions, or 1 prompt for Part B. */
export type PlanTask = { mode: Mode | "partB"; course?: string; size: number };

export type Plan = {
  /** The day in Pakistan, as YYYY-MM-DD. */
  date: string;
  programmeId: string;
  /** Milliseconds since 1970. Only work finished after this counts. */
  createdAt: number;
  tasks: PlanTask[];
};

/** A question from the study notes. It is separate from the question bank and its statistics. */
export type TheoryQuestion = {
  question: string;
  options: string[];
  correctIndex: number;
  explanationEn: string;
  /** Written only for some questions. */
  explanationUr?: string;
};

export type TheoryBlock =
  | { type: "text"; text: string }
  | { type: "heading"; text: string }
  | { type: "formula"; lines: string[] }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "code"; language: string; code: string };

export type TheoryChapter = {
  slug: string;
  title: string;
  objectives: string;
  blocks: TheoryBlock[];
  urdu: string;
  keyPoints: string[];
  mistakes: string[];
  questions: TheoryQuestion[];
};

export type TheoryBook = {
  slug: string;
  title: string;
  /** Slugs of the courses in the question bank that this book prepares for. */
  courses: string[];
  introEn: string;
  introUr: string;
  chapters: TheoryChapter[];
  revision: string[];
  test: TheoryQuestion[];
};

/** What the student has done on one page of the notes. The score is from the latest quiz. */
export type TheoryRecord = { read?: boolean; score?: Score };

export type Language = "en" | "ur";

/** Everything the site saves, by storage key. */
export type StoredData = {
  student: Student;
  attempt: CurrentAttempt;
  history: HistoryEntry[];
  stats: Record<string, QuestionStat>;
  partB: PartBAttempt[];
  draft: Draft;
  /** Today's plan. */
  plan: Plan;
  /** Reading progress, by "book/chapter". */
  theory: Record<string, TheoryRecord>;
  language: Language;
  /** Id of the past attempt opened on the result page. The latest one if missing. */
  viewing: string;
};
