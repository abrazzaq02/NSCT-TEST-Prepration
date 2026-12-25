import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/Notice";
import { PromptIntro } from "@/components/PromptChooser";
import { PromptPanel } from "@/components/PromptPanel";
import scenarios from "../../../public/scenarios.json";

export const metadata: Metadata = { title: "Prompt writing" };

// The scenarios are part of the page, so no request can fail or hang after it opens.
export default function PromptWritingPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <PromptIntro />
          <Loading text="Opening your saved work…" />
        </div>
      }
    >
      <PromptPanel scenarios={scenarios} />
    </Suspense>
  );
}
