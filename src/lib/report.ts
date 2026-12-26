import { REPOSITORY } from "@/config/site";
import type { Question } from "@/lib/types";

/** A GitHub page with a filled-in report. It holds only the question, never anything about the student. */
export function reportUrl(question: Question): string {
  const body = [
    `**Question id:** ${question.id}`,
    `**Question:** ${question.question}`,
    ...(question.code ? [`\`\`\`\n${question.code}\n\`\`\``] : []),
    `**Options:**\n${question.options.map((option) => `- ${option}`).join("\n")}`,
    `**Answer marked as correct:** ${question.options[question.correctIndex]}`,
    "**What is wrong?** (answer, explanation, Roman Urdu or spelling)",
    "",
    "**What should it be, and how do you know?**",
    "",
  ].join("\n\n");
  const params = new URLSearchParams({ title: `Mistake in ${question.id}`, body });
  return `${REPOSITORY}/issues/new?${params}`;
}

/** The same for a page of the study notes. */
export function theoryReportUrl(page: string): string {
  const body = [
    `**Page:** ${page}`,
    "**What is wrong?** (copy the sentence, or name the question)",
    "",
    "**What should it be, and how do you know?**",
    "",
  ].join("\n\n");
  return `${REPOSITORY}/issues/new?${new URLSearchParams({ title: `Mistake in theory: ${page}`, body })}`;
}
