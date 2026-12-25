"use client";

import Link from "next/link";
import { useState } from "react";
import { Confirm } from "@/components/Confirm";
import { MODE_NAMES } from "@/lib/modes";
import { write } from "@/lib/storage";
import { useStored } from "@/lib/useStored";

/** Shown only when there is an unfinished test. */
export function ResumeCard() {
  const attempt = useStored("attempt");
  const [asking, setAsking] = useState(false);
  if (!attempt) return null;
  const answered = attempt.questions.filter((item) => item.selected !== null).length;

  return (
    <section className="card space-y-3 border-2 border-olive" aria-labelledby="resume-heading">
      <h2 id="resume-heading" className="text-xl font-bold text-olive-dark">
        You have an unfinished test
      </h2>
      <p>
        {MODE_NAMES[attempt.mode]}: {answered} of {attempt.questions.length} answered. Your answers are saved.
      </p>
      {asking ? (
        <Confirm
          text="Discard this test? Its answers will be lost."
          action="Yes, discard"
          onConfirm={() => {
            setAsking(false);
            write("attempt", null);
          }}
          onCancel={() => setAsking(false)}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          <Link href="/test" className="btn btn-primary">
            Resume
          </Link>
          <button type="button" className="btn btn-secondary" onClick={() => setAsking(true)}>
            Discard
          </button>
        </div>
      )}
    </section>
  );
}
