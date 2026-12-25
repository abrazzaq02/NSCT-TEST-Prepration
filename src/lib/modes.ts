import type { Mode, Score } from "@/lib/types";

export const percent = ({ correct, total }: Score) => (total === 0 ? 0 : Math.round((correct / total) * 100));

export const MODE_NAMES: Record<Mode, string> = {
  quick: "Quick practice",
  standard: "Standard practice",
  course: "Course practice",
  weak: "Weak areas",
  mistakes: "My mistakes",
  new: "New questions",
  mock: "Full mock, Part A",
};
