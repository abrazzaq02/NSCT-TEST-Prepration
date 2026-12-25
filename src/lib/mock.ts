import { CORE_COURSES, EXAM, getDomainCourses, type Level } from "@/config/exam";
import { courseOf } from "@/lib/questions";
import { pickQuestions, shuffle, toAttemptQuestions } from "@/lib/select";
import type { AttemptQuestion, Question, QuestionStat } from "@/lib/types";

/** Splits a total by shares into whole numbers that add up exactly. */
function split<K extends string>(total: number, shares: Record<K, number>): Record<K, number> {
  const parts = (Object.keys(shares) as K[]).map((key) => {
    const exact = total * shares[key];
    // The small amount hides rounding noise such as 17.999999.
    const whole = Math.floor(exact + 1e-9);
    return { key, whole, rest: exact - whole };
  });
  let left = total - parts.reduce((sum, part) => sum + part.whole, 0);
  for (const part of [...parts].sort((a, b) => b.rest - a.rest)) {
    if (left <= 0) break;
    part.whole += 1;
    left -= 1;
  }
  return Object.fromEntries(parts.map((part) => [part.key, part.whole])) as Record<K, number>;
}

const SECTIONS = split(EXAM.partA.questions, {
  core: EXAM.partA.coreShare,
  domain: EXAM.partA.domainShare,
});
export const LEVEL_TARGET = split(EXAM.partA.questions, EXAM.partA.levelShare);

/** Equal count for each course. Courses chosen at random take what is left over. */
function courseCounts(slugs: string[], total: number): Map<string, number> {
  const base = Math.floor(total / slugs.length);
  const extra = new Set(shuffle(slugs).slice(0, total - base * slugs.length));
  return new Map(slugs.map((slug) => [slug, base + (extra.has(slug) ? 1 : 0)]));
}

export type Shortage = { slug: string; name: string; have: number; need: number };

/** Courses without enough questions for a mock. The mock is ready when this is empty. */
export function mockShortages(programmeId: string, countOf: (slug: string) => number): Shortage[] {
  const domain = getDomainCourses(programmeId);
  const check = (courses: typeof domain, total: number) =>
    courses.map(({ slug, name }) => ({
      slug,
      name,
      have: countOf(slug),
      need: Math.ceil(total / courses.length),
    }));
  return [...check(CORE_COURSES, SECTIONS.core), ...check(domain, SECTIONS.domain)].filter(
    ({ have, need }) => have < need,
  );
}

/** Swaps questions inside a course until the levels are as close to the target as swaps allow. */
function balanceLevels(picked: Question[], spare: Question[], stats: Record<string, QuestionStat>) {
  const excess: Record<Level, number> = {
    Understand: -LEVEL_TARGET.Understand,
    Apply: -LEVEL_TARGET.Apply,
    Analyze: -LEVEL_TARGET.Analyze,
    Evaluate: -LEVEL_TARGET.Evaluate,
  };
  for (const question of picked) excess[question.level] += 1;

  // First swap questions that are equally new to the student, then any others.
  const sameStatus = (a: Question, b: Question) => stats[a.id]?.last === stats[b.id]?.last;
  for (const allowed of [sameStatus, () => true]) {
    for (let i = 0; i < picked.length; i++) {
      const out = picked[i];
      if (excess[out.level] <= 0) continue;
      const j = spare.findIndex(
        (item) => courseOf(item.id) === courseOf(out.id) && excess[item.level] < 0 && allowed(out, item),
      );
      if (j === -1) continue;
      excess[out.level] -= 1;
      excess[spare[j].level] += 1;
      [picked[i], spare[j]] = [spare[j], out];
    }
  }
}

/** Section I first, then Section II, each in random order. Null if a course is too short. */
export function buildMock(
  programmeId: string,
  bank: Question[],
  stats: Record<string, QuestionStat>,
): AttemptQuestion[] | null {
  const inCourse = (slug: string) => bank.filter((question) => courseOf(question.id) === slug);
  if (mockShortages(programmeId, (slug) => inCourse(slug).length).length > 0) return null;

  const core = CORE_COURSES.map((course) => course.slug);
  const domain = getDomainCourses(programmeId).map((course) => course.slug);
  const counts = new Map([...courseCounts(core, SECTIONS.core), ...courseCounts(domain, SECTIONS.domain)]);

  const picked = [...counts].flatMap(([slug, count]) => pickQuestions(inCourse(slug), count, stats));
  const used = new Set(picked.map((question) => question.id));
  const spare = shuffle(bank.filter((question) => !used.has(question.id)));
  balanceLevels(picked, spare, stats);

  const section = (slugs: string[]) =>
    toAttemptQuestions(picked.filter((question) => slugs.includes(courseOf(question.id))));
  return [...section(core), ...section(domain)];
}
