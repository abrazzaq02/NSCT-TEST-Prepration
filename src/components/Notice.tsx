import Link from "next/link";

export function Loading({ text = "Loading…" }: { text?: string }) {
  return (
    <p role="status" className="card">
      {text}
    </p>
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
