"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="card space-y-4">
      <h1 className="text-2xl font-bold text-olive-dark">Something went wrong</h1>
      <p>This page could not be shown. Your saved progress has not been changed.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" onClick={() => retry()}>
          Try again
        </button>
        <a href="?" className="btn btn-secondary">
          Reload the page
        </a>
      </div>
    </div>
  );
}
