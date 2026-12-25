import { courseName, getStudentCourses } from "@/config/exam";
import type { TestSetup } from "@/lib/attempt";
import { questionCount } from "@/lib/manifest";
import { mockShortages } from "@/lib/mock";
import { courseProgress, MIN_ANSWERS, mistakeIds } from "@/lib/progress";
import type { HistoryEntry, QuestionStat } from "@/lib/types";

export type Suggestion = { text: string; label: string; setup: TestSetup };

const WEAK_BELOW = 0.6;
const MISTAKES_DUE = 3;

/** One clear next step. The first rule that fits wins. */
export function suggestNext(
  programmeId: string,
  stats: Record<string, QuestionStat>,
  history: HistoryEntry[],
): Suggestion {
  const slugs = getStudentCourses(programmeId).map((course) => course.slug);

  const [weakest] = courseProgress(stats, slugs)
    .filter(({ answered, correct }) => answered >= MIN_ANSWERS && correct / answered < WEAK_BELOW)
    .sort((a, b) => a.correct / a.answered - b.correct / b.answered);
  if (weakest) {
    const accuracy = Math.round((weakest.correct / weakest.answered) * 100);
    return {
      text: `Your accuracy in ${courseName(weakest.slug)} is ${accuracy}%. Revise this course first.`,
      label: `Practise ${courseName(weakest.slug)}`,
      setup: { mode: "course", course: weakest.slug, size: 10, feedback: "each" },
    };
  }

  const mistakes = mistakeIds(stats, slugs).length;
  if (mistakes >= MISTAKES_DUE) {
    return {
      text: `You have ${mistakes} questions that you last answered incorrectly. Try them again.`,
      label: "Revise my mistakes",
      setup: { mode: "mistakes", size: 10, feedback: "each" },
    };
  }

  const mockReady = mockShortages(programmeId, questionCount).length === 0;
  if (mockReady && !history.some((entry) => entry.mode === "mock")) {
    return {
      text: "You are ready to try a full mock. Keep 2 hours free.",
      label: "Start full mock",
      setup: { mode: "mock" },
    };
  }

  const total = slugs.reduce((sum, slug) => sum + questionCount(slug), 0);
  const seen = Object.keys(stats).filter((id) => slugs.some((slug) => id.startsWith(`${slug}-`))).length;
  if (seen < total) {
    return {
      text: `There are ${total - seen} questions you have not seen yet.`,
      label: "Try new questions",
      setup: { mode: "new", size: 10, feedback: "each" },
    };
  }
  return {
    text: "You have seen every question. Keep them fresh with a mixed test.",
    label: "Start standard practice",
    setup: { mode: "standard", size: 25, feedback: "end" },
  };
}
