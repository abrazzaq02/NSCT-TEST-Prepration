import Link from "next/link";

export function Loading({ text = "Loading…" }: { text?: string }) {
  return (
    <div className="card space-y-2">
      <p role="status">{text}</p>
      {/* Needs no JavaScript, so it also appears when the page's scripts cannot be loaded. */}
      <p className="slow-note text-sm">
        This is taking longer than usual. Check your connection, then{" "}
        <a href="?" className="font-semibold text-olive-dark underline">
          reload this page
        </a>
        .
      </p>
      <noscript>JavaScript is turned off in this browser. Turn it on to use this page.</noscript>
    </div>
  );
}

export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="card space-y-4">
      <p>The questions could not be loaded. Check your connection and try again. Your answers are saved.</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

type EmptyProps = { title: string; text: string; href: string; action: string };

export function Empty({ title, text, href, action }: EmptyProps) {
  return (
    <div className="card space-y-4">
      <h1 className="text-2xl font-bold text-olive-dark">{title}</h1>
      <p>{text}</p>
      <Link href={href} className="btn btn-primary">
        {action}
      </Link>
    </div>
  );
}
