// The only file that touches localStorage. Import it from client components only.
import { getProgramme } from "@/config/exam";
import { MODES, SEMESTERS, type StoredData } from "@/lib/types";

const PREFIX = "nsct-prep:";
const BACKUP_VERSION = 1;
export const FULL_ANSWERS_KEPT = 30;
export const PART_B_KEPT = 20;
export const NAME_MIN = 2;
export const NAME_MAX = 40;

export type StorageKey = keyof StoredData;

// ---------- Validation: saved and restored data is never trusted ----------

type Check = (value: unknown) => boolean;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isString: Check = (value) => typeof value === "string";
const isBoolean: Check = (value) => typeof value === "boolean";
const isCount: Check = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;
const isOption: Check = (value) => Number.isInteger(value) && Number(value) >= 0 && Number(value) <= 3;
const oneOf =
  (list: readonly unknown[]): Check =>
  (value) =>
    list.includes(value);
const listOf =
  (check: Check): Check =>
  (value) =>
    Array.isArray(value) && value.every(check);
const recordOf =
  (check: Check): Check =>
  (value) =>
    isObject(value) && Object.values(value).every(check);
const shape =
  (fields: Record<string, Check>): Check =>
  (value) =>
    isObject(value) && Object.entries(fields).every(([key, check]) => check(value[key]));

const optional =
  (check: Check): Check =>
  (value) =>
    value === undefined || check(value);
const isProgrammeId: Check = (value) => typeof value === "string" && getProgramme(value) !== undefined;
const isScore = shape({ correct: isCount, total: isCount });
const isQuizScore: Check = (value) =>
  isObject(value) &&
  Number.isInteger(value.correct) &&
  Number.isInteger(value.total) &&
  Number(value.correct) >= 0 &&
  Number(value.correct) <= Number(value.total);
const isAttemptQuestions = listOf(
  shape({
    id: isString,
    course: isString,
    optionOrder: (value) =>
      Array.isArray(value) && value.length === 4 && value.every(isOption) && new Set(value).size === 4,
    selected: (value) => value === null || isOption(value),
    marked: isBoolean,
    revealed: isBoolean,
  }),
);

const CHECKS: Record<StorageKey, Check> = {
  student: shape({
    name: (value) =>
      typeof value === "string" && value.trim().length >= NAME_MIN && value.trim().length <= NAME_MAX,
    programmeId: isProgrammeId,
    semester: oneOf(SEMESTERS),
  }),
  attempt: shape({
    id: isString,
    mode: oneOf(MODES),
    programmeId: isProgrammeId,
    feedback: oneOf(["each", "end"]),
    questions: isAttemptQuestions,
    startedAt: isCount,
    timeAllowedSeconds: (value) => value === null || isCount(value),
    activeSeconds: isCount,
    position: isCount,
  }),
  history: listOf(
    shape({
      id: isString,
      date: isCount,
      mode: oneOf(MODES),
      programmeId: isProgrammeId,
      score: isScore,
      unanswered: isCount,
      core: isScore,
      domain: isScore,
      courses: recordOf(isScore),
      levels: recordOf(isScore),
      timeUsedSeconds: isCount,
      timedOut: (value) => value === undefined || isBoolean(value),
      questions: (value) => value === undefined || isAttemptQuestions(value),
    }),
  ),
  stats: recordOf(
    shape({
      seen: isCount,
      answered: isCount,
      correct: isCount,
      last: oneOf(["correct", "incorrect", "unanswered"]),
      lastSeen: isCount,
    }),
  ),
  partB: listOf(
    shape({
      id: isString,
      date: isCount,
      scenarioId: isString,
      text: isString,
      wordCount: isCount,
      timedOut: optional(isBoolean),
      practice: optional(shape({ passed: listOf(isString), total: isCount })),
      ticked: optional(listOf(isString)),
      marks: optional(shape({ C1: isCount, C2: isCount, C3: isCount, C4: isCount, C5: isCount })),
      total: optional(isCount),
    }),
  ),
  draft: shape({
    id: isString,
    scenarioId: isString,
    text: isString,
    startedAt: isCount,
    submittedAt: (value) => value === null || isCount(value),
    ticked: listOf(isString),
  }),
  plan: shape({
    date: isString,
    programmeId: isProgrammeId,
    createdAt: isCount,
    tasks: listOf(
      shape({
        mode: oneOf([...MODES, "partB"]),
        course: (value) => value === undefined || isString(value),
        size: isCount,
      }),
    ),
  }),
  theory: recordOf(shape({ read: optional(isBoolean), score: optional(isQuizScore) })),
  language: oneOf(["en", "ur"]),
  viewing: isString,
};

const KEYS = Object.keys(CHECKS) as StorageKey[];

// ---------- Reading and writing ----------

// Values the browser refused to save. They last until the tab closes.
const unsaved = new Map<StorageKey, string | null>();
const parsed = new Map<StorageKey, { raw: string | null; value: unknown }>();
const listeners = new Set<() => void>();
let blocked: boolean | null = null;

function notify() {
  listeners.forEach((listener) => listener());
}

function readRaw(key: StorageKey): string | null {
  const pending = unsaved.get(key);
  if (pending !== undefined) return pending;
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

function writeRaw(key: StorageKey, raw: string | null): boolean {
  try {
    if (raw === null) window.localStorage.removeItem(PREFIX + key);
    else window.localStorage.setItem(PREFIX + key, raw);
    unsaved.delete(key);
    return true;
  } catch {
    unsaved.set(key, raw);
    return false;
  }
}

/** Returns the saved value, or null if there is none or it is damaged. */
export function read<K extends StorageKey>(key: K): StoredData[K] | null {
  const raw = readRaw(key);
  const cached = parsed.get(key);
  // The same object is returned until the data changes, which React relies on.
  if (cached && cached.raw === raw) return cached.value as StoredData[K] | null;

  let value: unknown = null;
  if (raw !== null) {
    try {
      const candidate: unknown = JSON.parse(raw);
      if (CHECKS[key](candidate)) value = candidate;
    } catch {
      // Damaged data is treated as missing.
    }
  }
  parsed.set(key, { raw, value });
  return value as StoredData[K] | null;
}

function trim<K extends StorageKey>(key: K, value: StoredData[K]): StoredData[K] {
  if (key === "history") {
    const history = [...(value as StoredData["history"])].sort((a, b) => a.date - b.date);
    const firstFull = history.length - FULL_ANSWERS_KEPT;
    return history.map((entry, index) =>
      index < firstFull ? { ...entry, questions: undefined } : entry,
    ) as StoredData[K];
  }
  if (key === "partB") {
    const partB = [...(value as StoredData["partB"])].sort((a, b) => a.date - b.date);
    return partB.slice(-PART_B_KEPT) as StoredData[K];
  }
  return value;
}

/** Saves a value. Returns false if the browser could not store it permanently. */
export function write<K extends StorageKey>(key: K, value: StoredData[K] | null): boolean {
  const saved = writeRaw(key, value === null ? null : JSON.stringify(trim(key, value)));
  notify();
  return saved;
}

export function deleteAll(): boolean {
  const saved = KEYS.map((key) => writeRaw(key, null)).every(Boolean);
  notify();
  return saved;
}

/** True when progress will be lost as soon as the tab closes. */
export function isTemporary(): boolean {
  if (blocked === null) {
    try {
      const probe = `${PREFIX}probe`;
      window.localStorage.setItem(probe, "1");
      window.localStorage.removeItem(probe);
      blocked = false;
    } catch {
      blocked = true;
    }
  }
  return blocked || unsaved.size > 0;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Keeps two open tabs in step with each other.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

// ---------- Backup ----------

export function createBackup(): string {
  const data = Object.fromEntries(
    KEYS.map((key) => [key, read(key)] as const).filter(([, value]) => value !== null),
  );
  return JSON.stringify(
    { app: "nsct-prep", version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data },
    null,
    2,
  );
}

export type ParsedBackup =
  | { ok: true; data: Partial<StoredData> & Pick<StoredData, "student"> }
  | { ok: false; error: string };

/** Checks a backup file without changing anything. */
export function parseBackup(text: string): ParsedBackup {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file is not valid JSON." };
  }
  if (!isObject(file) || file.app !== "nsct-prep" || !isObject(file.data)) {
    return { ok: false, error: "This is not an NSCT Prep backup file." };
  }
  if (file.version !== BACKUP_VERSION) {
    return { ok: false, error: "This backup was made by a different version of NSCT Prep." };
  }
  const data = file.data;
  if (data.student === undefined) {
    return { ok: false, error: "This backup has no student details." };
  }
  const damaged = KEYS.find((key) => data[key] !== undefined && !CHECKS[key](data[key]));
  if (damaged) {
    return { ok: false, error: `This backup is damaged (section "${damaged}").` };
  }
  return { ok: true, data: data as Partial<StoredData> & Pick<StoredData, "student"> };
}

/** Replaces everything saved in this browser with the backup. */
export function restoreBackup(data: Partial<StoredData>): boolean {
  const saved = KEYS.map((key) => {
    const value = data[key];
    return writeRaw(key, value === undefined ? null : JSON.stringify(trim(key, value)));
  }).every(Boolean);
  notify();
  return saved;
}
