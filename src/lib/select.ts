import { courseOf } from "@/lib/questions";
import type { AttemptQuestion, Question, QuestionStat } from "@/lib/types";

export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** 0 = never seen, 1 = not answered correctly last time, 2 = answered correctly last time. */
function priority(stat: QuestionStat | undefined): 0 | 1 | 2 {
  if (!stat) return 0;
  return stat.last === "correct" ? 2 : 1;
}

/**
 * Picks up to `count` different questions: unseen first, then previously wrong,
 * then the oldest seen. Unseen and wrong questions are spread evenly over the courses.
 */
export function pickQuestions(
  candidates: Question[],
  count: number,
  stats: Record<string, QuestionStat>,
): Question[] {
  const groups: [Question[], Question[], Question[]] = [[], [], []];
  for (const question of shuffle(candidates)) groups[priority(stats[question.id])].push(question);

  const picked: Question[] = [];
  const perCourse = new Map<string, number>();
  const used = (question: Question) => perCourse.get(courseOf(question.id)) ?? 0;

  for (const group of [groups[0], groups[1]]) {
    while (group.length > 0 && picked.length < count) {
      const fewest = Math.min(...group.map(used));
      const [question] = group.splice(
        group.findIndex((item) => used(item) === fewest),
        1,
      );
      perCourse.set(courseOf(question.id), fewest + 1);
      picked.push(question);
    }
  }
  const oldestFirst = groups[2].sort((a, b) => stats[a.id].lastSeen - stats[b.id].lastSeen);
  picked.push(...oldestFirst.slice(0, count - picked.length));
  return picked;
}

export function toAttemptQuestions(questions: Question[]): AttemptQuestion[] {
  return shuffle(questions).map((question) => ({
    id: question.id,
    course: courseOf(question.id),
    optionOrder: shuffle([0, 1, 2, 3]),
    selected: null,
    marked: false,
    revealed: false,
  }));
}
