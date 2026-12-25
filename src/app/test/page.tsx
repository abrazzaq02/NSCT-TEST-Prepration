import type { Metadata } from "next";
import { TestPanel } from "@/components/TestPanel";

export const metadata: Metadata = { title: "Test" };

export default function TestPage() {
  return <TestPanel />;
}
