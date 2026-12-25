"use client";

import Link from "next/link";
import { StartTest } from "@/components/StartTest";
import { daysUntilTest, formatDay } from "@/lib/dates";
import { describe, minutesFor, nextMock, setupFor } from "@/lib/plan";
import type { PlanTask } from "@/lib/types";
import { usePlan } from "@/lib/usePlan";

type TaskButtonProps = { programmeId: string; task: PlanTask; label: string; className?: string };

/** Starts a planned test, or opens the Part B page. */
export function TaskButton({ programmeId, task, label, className = "btn-primary" }: TaskButtonProps) {
  const setup = setupFor(task);
  const { title } = describe(task);
  const description = title.startsWith(label) ? undefined : `${label}: ${title}`;
  return setup ? (
    <StartTest programmeId={programmeId} setup={setup} label={label} description={description} className={className} />
  ) : (
    <Link href="/prompt-writing" className={`btn ${className}`}>
      {label}
    </Link>
  );
}

export function PlanCard({ programmeId }: { programmeId: string }) {
  const today = usePlan(programmeId);
  if (!today) return null;
  const days = daysUntilTest();
  if (days < 0) return null;

  const { tasks } = today;
  const doneCount = tasks.filter(({ done }) => done).length;
  const first = tasks.findIndex(({ done }) => !done);
  const minutes = tasks.reduce((sum, { task, done }) => sum + (done ? 0 : minutesFor(task)), 0);
  const mock = nextMock(programmeId);

  return (
    <section className="card space-y-4 border-2 border-olive" aria-labelledby="plan-heading">
      <div>
        <h2 id="plan-heading" className="text-xl font-bold text-olive-dark">
          Today&apos;s plan
        </h2>
        {tasks.length > 0 && (
          <p>
            {doneCount} of {tasks.length} done{first >= 0 && ` · about ${minutes} minutes left`}
          </p>
        )}
      </div>
      {days === 0 && <p>The test is today. No more practice is planned. Eat well, arrive early and stay calm.</p>}
      {days === 1 && <p>The test is tomorrow. Keep today light and sleep early.</p>}
      {tasks.length > 0 && (
        <ol className="divide-y divide-sage/50">
          {tasks.map(({ task, done }, index) => {
            const { title, reason, action } = describe(task);
            return (
              <li key={index} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="min-w-0 basis-52 grow">
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm">
                    {reason} About {minutesFor(task)} minutes.
                  </span>
                </span>
                {done ? (
                  <span className="font-semibold text-good">✓ Done</span>
                ) : (
                  <TaskButton
                    programmeId={programmeId}
                    task={task}
                    label={action}
                    className={index === first ? "btn-primary" : "btn-secondary"}
                  />
                )}
              </li>
            );
          })}
        </ol>
      )}
      {tasks.length > 0 && first < 0 && (
        <p role="status" className="font-semibold">
          Well done! You finished today&apos;s plan.{days > 1 && " A new one will be ready tomorrow."}
        </p>
      )}
      <div className="space-y-1 text-sm">
        {mock !== null && <p>Next full mock in your plan: {formatDay(mock)}. Keep 2 hours free.</p>}
        {tasks.length > 0 && <p>A test counts as done when you answer at least half of it.</p>}
      </div>
    </section>
  );
}
