import manifest from "../../public/questions/manifest.json";

const courses: Record<string, number> = manifest.courses;

export const totalQuestions: number = manifest.total;

/** Real number of questions in a course. 0 if it has no file yet. */
export function questionCount(slug: string): number {
  return courses[slug] ?? 0;
}
