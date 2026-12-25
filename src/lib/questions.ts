import type { Question } from "@/lib/types";

export type QuestionMap = Map<string, Question>;

const files = new Map<string, Promise<Question[]>>();

/** Question ids are always the course slug, a dash and a number. */
export function courseOf(questionId: string): string {
  return questionId.slice(0, questionId.lastIndexOf("-"));
}

async function fetchCourse(slug: string): Promise<Question[]> {
  const response = await fetch(`/questions/${slug}.json`);
  if (!response.ok) throw new Error(`Could not load ${slug} (${response.status})`);
  return response.json();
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
