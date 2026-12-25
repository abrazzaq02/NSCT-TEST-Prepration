import { EXAM, POINTS_PER_CHECK, RUBRIC, type CriterionCode } from "@/config/exam";
import { read, write } from "@/lib/storage";
import type { Draft, Scenario } from "@/lib/types";

let file: Promise<Scenario[]> | null = null;

export function loadScenarios(): Promise<Scenario[]> {
  if (!file) {
    file = fetch("/scenarios.json").then((response) => {
      if (!response.ok) throw new Error(`Could not load the scenarios (${response.status})`);
      return response.json();
    });
    // A failed download may be tried again.
    file.catch(() => {
      file = null;
    });
  }
  return file;
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export function draftEnd(draft: Draft): number {
  return draft.startedAt + EXAM.partB.minutes * 60_000;
}

export function startDraft(scenarioId: string): void {
  const now = Date.now();
  write("draft", { id: `b-${now.toString(36)}`, scenarioId, text: "", startedAt: now, submittedAt: null, ticked: [] });
}

/** Saves the text. Nothing may change after submission or after the time has ended. */
export function saveText(text: string): void {
  const draft = read("draft");
  if (!draft || draft.submittedAt !== null || Date.now() >= draftEnd(draft)) return;
  write("draft", { ...draft, text });
}

export function submitDraft(): void {
  const draft = read("draft");
  if (!draft || draft.submittedAt !== null) return;
  write("draft", { ...draft, submittedAt: Math.min(Date.now(), draftEnd(draft)) });
}

export function toggleTick(tick: string): void {
  const draft = read("draft");
  if (!draft) return;
  const ticked = draft.ticked.includes(tick)
    ? draft.ticked.filter((item) => item !== tick)
    : [...draft.ticked, tick];
  write("draft", { ...draft, ticked });
}

export function tickId(code: CriterionCode, index: number): string {
  return `${code}-${index}`;
}

export function marksFor(ticked: string[]): Record<CriterionCode, number> {
  return Object.fromEntries(
    RUBRIC.map(({ code, checks }) => [
      code,
      checks.filter((_, index) => ticked.includes(tickId(code, index))).length * POINTS_PER_CHECK,
    ]),
  ) as Record<CriterionCode, number>;
}

export function totalOf(marks: Record<CriterionCode, number>): number {
  return RUBRIC.reduce((sum, { code }) => sum + marks[code], 0);
}

/** Moves the marked draft into the saved attempts, once. Returns its id. */
export function finishDraft(): string | null {
  const draft = read("draft");
  if (!draft || draft.submittedAt === null) return null;
  const attempts = read("partB") ?? [];
  if (!attempts.some((entry) => entry.id === draft.id)) {
    const marks = marksFor(draft.ticked);
    write("partB", [
      ...attempts,
      {
        id: draft.id,
        date: draft.submittedAt,
        scenarioId: draft.scenarioId,
        text: draft.text,
        wordCount: countWords(draft.text),
        marks,
        total: totalOf(marks),
      },
    ]);
  }
  write("draft", null);
  return draft.id;
}
