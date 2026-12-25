"use client";

import { useEffect, useState } from "react";
import { loadQuestions, type QuestionMap } from "@/lib/questions";

type State = { key: string; questions: QuestionMap | null; failed: boolean };

/** Loads the files of these courses. `questions` is null until they are ready. */
export function useQuestions(slugs: string[]) {
  const [tries, setTries] = useState(0);
  const [state, setState] = useState<State>({ key: "", questions: null, failed: false });
  const courses = [...new Set(slugs)].sort().join(" ");
  const key = `${tries} ${courses}`;

  useEffect(() => {
    let active = true;
    loadQuestions(courses.split(" ").filter(Boolean)).then(
      (questions) => active && setState({ key, questions, failed: false }),
      () => active && setState({ key, questions: null, failed: true }),
    );
    return () => {
      active = false;
    };
  }, [key, courses]);

  const current = state.key === key;
  return {
    questions: current ? state.questions : null,
    failed: current && state.failed,
    retry: () => setTries((count) => count + 1),
  };
}
