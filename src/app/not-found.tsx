import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card space-y-4">
      <h1 className="text-2xl font-bold text-olive-dark">Page not found</h1>
      <p>This page does not exist.</p>
      <Link href="/" className="btn btn-primary">
        Go to Home
      </Link>
    </div>
  );
}
