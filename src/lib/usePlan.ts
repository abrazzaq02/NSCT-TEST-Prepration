"use client";

import { useEffect, useSyncExternalStore } from "react";
import { karachiDate } from "@/lib/dates";
import { createPlan, isDone } from "@/lib/plan";
import { write } from "@/lib/storage";
import type { Plan, PlanTask } from "@/lib/types";
import { useStored } from "@/lib/useStored";

function onReturn(listener: () => void): () => void {
  document.addEventListener("visibilitychange", listener);
  window.addEventListener("focus", listener);
  return () => {
    document.removeEventListener("visibilitychange", listener);
    window.removeEventListener("focus", listener);
  };
}

export type TodaysPlan = { plan: Plan; tasks: { task: PlanTask; done: boolean }[] };

/** Today's plan, made on the first visit of each day. Undefined until it is ready. */
export function usePlan(programmeId: string): TodaysPlan | undefined {
  // Checked again when the student comes back to a page that was left open overnight.
  const today = useSyncExternalStore(onReturn, () => karachiDate(), () => undefined);
  const plan = useStored("plan");
  const stats = useStored("stats");
  const history = useStored("history");
  const partB = useStored("partB");

  const loading =
    today === undefined || plan === undefined || stats === undefined || history === undefined || partB === undefined;
  const current = !loading && plan !== null && plan.date === today && plan.programmeId === programmeId;

  useEffect(() => {
    if (loading || current) return;
    write("plan", createPlan(programmeId, { stats: stats ?? {}, history: history ?? [], partB: partB ?? [] }, plan));
  }, [loading, current, programmeId, plan, stats, history, partB]);

  if (loading || !current) return undefined;
  const data = { stats: stats ?? {}, history: history ?? [], partB: partB ?? [] };
  return { plan, tasks: plan.tasks.map((task) => ({ task, done: isDone(task, plan, data) })) };
}
