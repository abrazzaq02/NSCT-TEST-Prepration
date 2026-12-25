import { EXAM } from "@/config/exam";

/** Calendar date in Pakistan, as YYYY-MM-DD. */
export function karachiDate(time: number | Date = Date.now()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: EXAM.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(time);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Whole days from today (in Pakistan) to the test. Negative once it has passed. */
export function daysUntilTest(now: number | Date = Date.now()): number {
  return Math.round((Date.parse(EXAM.testDate) - Date.parse(karachiDate(now))) / 86_400_000);
}

/** Days in a row with a finished attempt, up to today. Today may still be missing. */
export function studyStreak(times: number[], now: number = Date.now()): number {
  const days = new Set(times.map((time) => karachiDate(time)));
  const dayMs = 86_400_000;
  let day = Date.parse(karachiDate(now));
  const has = (value: number) => days.has(new Date(value).toISOString().slice(0, 10));
  if (!has(day)) day -= dayMs;
  let streak = 0;
  while (has(day)) {
    streak += 1;
    day -= dayMs;
  }
  return streak;
}

export function formatDay(time: number): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: EXAM.timeZone, day: "numeric", month: "short" }).format(time);
}

export function formatTestDate(): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(EXAM.testDate));
}
