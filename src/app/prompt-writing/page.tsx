import type { Metadata } from "next";
import { PromptPanel } from "@/components/PromptPanel";

export const metadata: Metadata = { title: "Prompt writing" };

export default function PromptWritingPage() {
  return <PromptPanel />;
}
