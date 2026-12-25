import { courseOf } from "@/lib/questions";
import { questionCount } from "@/lib/manifest";
import type { QuestionStat } from "@/lib/types";

type Stats = Record<string, QuestionStat>;

/** A course is not called weak or strong before this many answers. */
export const MIN_ANSWERS = 5;

export type CourseProgress = { slug: string; answered: number; correct: number };

export function courseProgress(stats: Stats, slugs: string[]): CourseProgress[] {
  const progress = new Map(slugs.map((slug) => [slug, { slug, answered: 0, correct: 0 }]));
  for (const [id, stat] of Object.entries(stats)) {
    const course = progress.get(courseOf(id));
    if (!course) continue;
    course.answered += stat.answered;
    course.correct += stat.correct;
  }
  return [...progress.values()];
}

/** Up to 3 courses with the lowest accuracy, weakest first. */
export function weakCourses(stats: Stats, slugs: string[]): string[] {
  return courseProgress(stats, slugs)
    .filter((course) => course.answered >= MIN_ANSWERS && course.correct < course.answered)
    .sort((a, b) => a.correct / a.answered - b.correct / b.answered)
    .slice(0, 3)
    .map((course) => course.slug);
}

/** Questions in these courses that the student has answered at least once, and the rest. */
export function coverage(stats: Stats, slugs: string[]): { attempted: number; remaining: number } {
  const total = slugs.reduce((sum, slug) => sum + questionCount(slug), 0);
  const attempted = Object.keys(stats).filter((id) => stats[id].answered > 0 && slugs.includes(courseOf(id))).length;
  return { attempted, remaining: Math.max(total - attempted, 0) };
}

export function mistakeIds(stats: Stats, slugs: string[]): string[] {
  return Object.keys(stats).filter((id) => stats[id].last === "incorrect" && slugs.includes(courseOf(id)));
}
