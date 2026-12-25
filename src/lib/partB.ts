import { bandFor, EXAM, POINTS_PER_CHECK, RUBRIC, type CriterionCode } from "@/config/exam";
import { PRACTICE_MARKS } from "@/config/practice";
import { evaluate } from "@/lib/evaluate";
import { read, write } from "@/lib/storage";
import type { Draft, PartBAttempt, Scenario } from "@/lib/types";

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

/** Moves the draft into the saved attempts, once, with its practice marks. Returns the attempt's id. */
export function submitDraft(scenario: Scenario | undefined): string | null {
  const draft = read("draft");
  if (!draft) return null;
  const attempts = read("partB") ?? [];
  if (!attempts.some((entry) => entry.id === draft.id)) {
    const date = draft.submittedAt ?? Math.min(Date.now(), draftEnd(draft));
    write("partB", [
      ...attempts,
      {
        id: draft.id,
        date,
        scenarioId: draft.scenarioId,
        text: draft.text,
        wordCount: countWords(draft.text),
        timedOut: date >= draftEnd(draft),
        practice: scenario && evaluate(draft.text, scenario),
        ...selfMarks(draft.ticked),
      },
    ]);
  }
  write("draft", null);
  return draft.id;
}

function selfMarks(ticked: string[]): Pick<PartBAttempt, "ticked" | "marks" | "total"> {
  if (ticked.length === 0) return { ticked: undefined, marks: undefined, total: undefined };
  const marks = marksFor(ticked);
  return { ticked, marks, total: totalOf(marks) };
}

/** Ticks or clears one line of the student's own marking. */
export function toggleTick(attemptId: string, tick: string): void {
  const attempts = read("partB") ?? [];
  write(
    "partB",
    attempts.map((entry) => {
      if (entry.id !== attemptId) return entry;
      const old = entry.ticked ?? [];
      return { ...entry, ...selfMarks(old.includes(tick) ? old.filter((item) => item !== tick) : [...old, tick]) };
    }),
  );
}

/** One line for lists of past prompts. */
export function scoreText({ practice, total }: PartBAttempt): string {
  const parts = [
    practice && `Practice score ${practice.total}/${PRACTICE_MARKS}`,
    total !== undefined && `Self-marked ${total}/${EXAM.partB.marks} (${bandFor(total)})`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : "Not marked";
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
