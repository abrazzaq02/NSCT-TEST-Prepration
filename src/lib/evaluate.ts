import { EXAM } from "@/config/exam";
import {
  FEW_FACTS_LIMIT,
  MIN_FACT_SHARE,
  MIN_WORD_VARIETY,
  MIN_WORDS_TO_CHECK,
  POINTS_PER_PRACTICE_CHECK,
  PRACTICE_CRITERIA,
  PRACTICE_MARKS,
  REPETITION_LIMIT,
  type PracticeCheck,
  type Rule,
} from "@/config/practice";
import type { PracticeResult, Scenario } from "@/lib/types";

const COMMON = new Set(
  "about after also been before being could each every from have into more most must only other over same some such than that their them then there these they this those very what when where which will with would your".split(" "),
);

export const wordsOf = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [];

/** Meaningful words, cut to 5 letters so that "farmer" and "farmers" match. Numbers stay whole. */
function termsOf(text: string): Set<string> {
  const terms = wordsOf(text.replace(/(\d),(?=\d)/g, "$1"))
    .filter((word) => /^\d+$/.test(word) || (word.length > 3 && !COMMON.has(word)))
    .map((word) => word.slice(0, /^\d/.test(word) ? undefined : 5));
  return new Set(terms);
}

function shared(text: Set<string>, source: string): { count: number; share: number } {
  const terms = [...termsOf(source)];
  const count = terms.filter((term) => text.has(term)).length;
  return { count, share: terms.length === 0 ? 0 : count / terms.length };
}

/** The share of the text that repeats six or more scenario words in a row. */
function copiedShare(text: string, scenario: Scenario): number {
  const SIZE = 6;
  const runs = (words: string[]) => words.slice(SIZE - 1).map((_, index) => words.slice(index, index + SIZE).join(" "));
  const source = [scenario.situation, ...scenario.details, ...scenario.constraints, scenario.task];
  const known = new Set(source.flatMap((part) => runs(wordsOf(part))));
  const own = runs(wordsOf(text));
  return own.length === 0 ? 0 : own.filter((run) => known.has(run)).length / own.length;
}

function measure(name: Extract<Rule, { measure: string }>["measure"], text: string, scenario: Scenario): number {
  switch (name) {
    case "paragraphs":
      return text.split(/\n+/).filter((line) => line.trim() !== "").length;
    case "wordsPerSentence": {
      const sentences = text.split(/[.!?:]+(?:\s|$)|\n+/).filter((part) => wordsOf(part).length > 1);
      return sentences.length === 0 ? Infinity : wordsOf(text).length / sentences.length;
    }
    case "copiedShare":
      return copiedShare(text, scenario);
    case "facts":
      return shared(termsOf(text), [scenario.situation, ...scenario.details].join(" ")).share;
    case "constraints": {
      const terms = termsOf(text);
      return scenario.constraints.filter((item) => {
        const { count, share } = shared(terms, item);
        return count >= 2 && share >= 0.3;
      }).length;
    }
  }
}

function passes(rule: Rule, text: string, scenario: Scenario): boolean {
  if ("pattern" in rule) {
    return new Set((text.match(rule.pattern) ?? []).map((match) => match.trim().toLowerCase())).size >= rule.atLeast;
  }
  const value = measure(rule.measure, text, scenario);
  return "atLeast" in rule ? value >= rule.atLeast : value <= rule.atMost;
}

export type MarkLimit = { limit: number; reason: "short" | "repeated" | "facts" };

/** The most marks a text can get if it is short, repeats itself or ignores the scenario. Otherwise null. */
export function markLimit(text: string, scenario: Scenario): MarkLimit | null {
  const words = wordsOf(text);
  const limits: MarkLimit[] = [];
  if (words.length < EXAM.partB.minWords) {
    limits.push({ limit: Math.floor((words.length / EXAM.partB.minWords) * PRACTICE_MARKS), reason: "short" });
  }
  if (words.length > 0 && new Set(words).size / words.length < MIN_WORD_VARIETY) {
    limits.push({ limit: REPETITION_LIMIT, reason: "repeated" });
  }
  if (measure("facts", text, scenario) < MIN_FACT_SHARE) limits.push({ limit: FEW_FACTS_LIMIT, reason: "facts" });
  return limits.sort((a, b) => a.limit - b.limit)[0] ?? null;
}

/** Checks a prompt with the rules in src/config/practice.ts. The same text always gets the same marks. */
export function evaluate(text: string, scenario: Scenario): PracticeResult {
  const passed =
    wordsOf(text).length < MIN_WORDS_TO_CHECK
      ? []
      : PRACTICE_CRITERIA.flatMap((criterion) => criterion.checks)
          .filter((check) => passes(check.rule, text, scenario))
          .map((check) => check.id);
  return { passed, total: Math.min(passed.length * POINTS_PER_PRACTICE_CHECK, markLimit(text, scenario)?.limit ?? PRACTICE_MARKS) };
}

export type Feedback = {
  criteria: { id: string; name: string; score: number; marks: number; good: boolean }[];
  strengths: PracticeCheck[];
  mistakes: PracticeCheck[];
};

export function feedbackFor({ passed }: PracticeResult): Feedback {
  const checks = PRACTICE_CRITERIA.flatMap((criterion) => criterion.checks);
  return {
    criteria: PRACTICE_CRITERIA.map((criterion) => {
      const count = criterion.checks.filter((check) => passed.includes(check.id)).length;
      return {
        id: criterion.id,
        name: criterion.name,
        score: count * POINTS_PER_PRACTICE_CHECK,
        marks: criterion.checks.length * POINTS_PER_PRACTICE_CHECK,
        good: count / criterion.checks.length >= 0.75,
      };
    }),
    strengths: checks.filter((check) => passed.includes(check.id)),
    mistakes: checks.filter((check) => !passed.includes(check.id)),
  };
}

export type ImprovedPart = { text: string; added: boolean };

/** The student's own text with the missing parts written in. Context goes before it, requests after it. */
export function improve(text: string, { passed }: PracticeResult, scenario: Scenario): ImprovedPart[] {
  const missing = (ids: string[]): ImprovedPart[] =>
    PRACTICE_CRITERIA.filter((criterion) => ids.includes(criterion.id))
      .flatMap((criterion) => criterion.checks)
      .filter((check) => check.addition && !passed.includes(check.id))
      .map((check) => ({ text: check.addition!(scenario), added: true }));
  const own = text.trim() === "" ? [] : [{ text: text.trim(), added: false }];
  return [...missing(["context"]), ...missing(["clarity"]), ...own, ...missing(["specificity", "instructions", "output"])];
}
