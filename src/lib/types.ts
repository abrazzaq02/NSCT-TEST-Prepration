import type { Level } from "@/config/exam";

export const SEMESTERS = ["7th", "8th", "Graduated / Other"] as const;
export type Semester = (typeof SEMESTERS)[number];

export type Student = { name: string; programmeId: string; semester: Semester };

export const MODES = ["quick", "standard", "course", "weak", "mistakes", "new", "mock"] as const;
export type Mode = (typeof MODES)[number];

export type AttemptQuestion = {
  id: string;
  course: string;
  /** Original option indexes in the order the student sees them. */
  optionOrder: number[];
  /** Original index of the chosen option, never its position on screen. */
  selected: number | null;
  marked: boolean;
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
  /** Full answers. Kept only for the latest attempts. */
  questions?: AttemptQuestion[];
};

export type QuestionStat = {
  seen: number;
  correct: number;
  last: "correct" | "incorrect" | "unanswered";
  lastSeen: number;
};

export type PartBAttempt = {
  id: string;
  date: number;
  scenarioId: string;
  text: string;
  wordCount: number;
  marks: { C1: number; C2: number; C3: number; C4: number; C5: number };
  total: number;
};

/** Everything the site saves, by storage key. */
export type StoredData = {
  student: Student;
  attempt: CurrentAttempt;
  history: HistoryEntry[];
  stats: Record<string, QuestionStat>;
  partB: PartBAttempt[];
};
