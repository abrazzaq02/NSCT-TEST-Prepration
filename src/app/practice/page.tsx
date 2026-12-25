import type { Metadata } from "next";
import { PracticePanel } from "@/components/PracticePanel";

export const metadata: Metadata = { title: "Practice" };

export default function PracticePage() {
  return <PracticePanel />;
}
