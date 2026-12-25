import type { Question } from "@/lib/types";

export type QuestionMap = Map<string, Question>;

const files = new Map<string, Promise<Question[]>>();

/** Question ids are always the course slug, a dash and a number. */
export function courseOf(questionId: string): string {
  return questionId.slice(0, questionId.lastIndexOf("-"));
}

/** A request that never answers must end in an error, not in endless loading. */
const TIMEOUT_MS = 15_000;

async function fetchCourse(slug: string): Promise<Question[]> {
  const response = await fetch(`/questions/${slug}.json`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Could not load ${slug} (${response.status})`);
  const questions: unknown = await response.json();
  if (!Array.isArray(questions)) throw new Error(`The file for ${slug} is damaged`);
  return questions;
}

/** Loads the question files of these courses. Each file is fetched once per visit. */
export async function loadQuestions(slugs: string[]): Promise<QuestionMap> {
  const lists = await Promise.all(
    slugs.map((slug) => {
      let file = files.get(slug);
      if (!file) {
        file = fetchCourse(slug);
        files.set(slug, file);
        // A failed download may be tried again.
        file.catch(() => files.delete(slug));
      }
      return file;
    }),
  );
  return new Map(lists.flat().map((question) => [question.id, question]));
}
