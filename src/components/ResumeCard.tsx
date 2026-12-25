"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Confirm } from "@/components/Confirm";
import { endTime, isExpired, submitIfExpired } from "@/lib/attempt";
import { MODE_NAMES } from "@/lib/modes";
import { write } from "@/lib/storage";
import { useStored } from "@/lib/useStored";

/** Shown only when there is an unfinished test. */
export function ResumeCard() {
  const attempt = useStored("attempt");
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [scored, setScored] = useState(false);
  const expired = Boolean(attempt && isExpired(attempt));

  // The time ended while the site was closed, so the saved answers are scored now.
  useEffect(() => {
    if (expired) {
      submitIfExpired().then(
        () => setScored(true),
        () => setFailed(true),
      );
    }
  }, [expired]);

  if (!attempt) {
    if (!scored) return null;
    return (
      <section className="card space-y-3 border-2 border-olive" role="status">
        <p className="font-semibold">The time for your last test ended, so it was submitted automatically.</p>
        <Link href="/result" className="btn btn-primary">
          See my result
        </Link>
      </section>
    );
  }
  if (expired) {
    return (
      <section className="card space-y-3 border-2 border-olive" role="status">
        <p className="font-semibold">The time for your last test has ended. Your answers are saved.</p>
        {failed ? (
          <Link href="/test" className="btn btn-primary">
            Get my result
          </Link>
        ) : (
          <p>Scoring it now…</p>
        )}
      </section>
    );
  }
  const end = endTime(attempt);
  const answered = attempt.questions.filter((item) => item.selected !== null).length;

  return (
    <section className="card space-y-3 border-2 border-olive" aria-labelledby="resume-heading">
      <h2 id="resume-heading" className="text-xl font-bold text-olive-dark">
        You have an unfinished test
      </h2>
      <p>
        {MODE_NAMES[attempt.mode]}: {answered} of {attempt.questions.length} answered. Your answers are saved.
      </p>
      {end !== null && (
        <p className="font-medium">
          The clock is still running. The time ends at{" "}
          {new Date(end).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}.
        </p>
      )}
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
