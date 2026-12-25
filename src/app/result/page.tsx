import type { Metadata } from "next";
import { ResultPanel } from "@/components/ResultPanel";

export const metadata: Metadata = { title: "Result" };

export default function ResultPage() {
  return <ResultPanel />;
}
