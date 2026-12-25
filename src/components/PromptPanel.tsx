"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Loading } from "@/components/Notice";
import { PromptChooser, PromptIntro } from "@/components/PromptChooser";
import { PromptFeedback } from "@/components/PromptFeedback";
import { PromptWorkspace } from "@/components/PromptWorkspace";
import { submitDraft } from "@/lib/partB";
import type { Scenario } from "@/lib/types";
import { useStored } from "@/lib/useStored";

// The open attempt is in the address, so that a refresh and the Back button work.
const PARAM = "attempt";

function openAttempt(id: string | null) {
  window.history.pushState(null, "", id ? `?${PARAM}=${encodeURIComponent(id)}` : window.location.pathname);
  window.scrollTo({ top: 0 });
}

export function PromptPanel({ scenarios }: { scenarios: Scenario[] }) {
  const openId = useSearchParams().get(PARAM);
  const draft = useStored("draft");
  const attempts = useStored("partB");
  const find = (id: string) => scenarios.find((scenario) => scenario.id === id);
  const submit = () => {
    const current = draft && find(draft.scenarioId);
    const id = submitDraft(current || undefined);
    if (id) openAttempt(id);
  };

  // Work that was submitted before the automatic check existed is moved to the saved attempts.
  const waiting = Boolean(draft && draft.submittedAt !== null);
  const waitingScenario = draft ? find(draft.scenarioId) : undefined;
  useEffect(() => {
    if (!waiting) return;
    const id = submitDraft(waitingScenario);
    if (id) openAttempt(id);
  }, [waiting, waitingScenario]);

  if (draft === undefined || attempts === undefined || waiting) {
    return (
      <div className="space-y-6">
        <PromptIntro />
        <Loading text="Opening your saved work…" />
      </div>
    );
  }
  const open = attempts?.find((entry) => entry.id === openId);
  if (open) {
    return (
      <PromptFeedback
        key={open.id}
        attempt={open}
        scenario={find(open.scenarioId)}
        onClose={() => openAttempt(null)}
      />
    );
  }
  if (draft) {
    return <PromptWorkspace key={draft.id} draft={draft} scenario={find(draft.scenarioId)} onSubmit={submit} />;
  }
  return <PromptChooser scenarios={scenarios} attempts={attempts ?? []} onOpen={openAttempt} />;
}
