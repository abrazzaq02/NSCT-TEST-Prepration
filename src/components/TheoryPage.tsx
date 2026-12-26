import Link from "next/link";
import { theoryReportUrl } from "@/lib/report";

type Props = {
  /** The pages above this one. */
  trail: { href: string; label: string }[];
  title: string;
  /** Named in a mistake report. Leave it out to hide the report link. */
  reportAs?: string;
  children: React.ReactNode;
};

/** The frame that every page of the study notes shares. */
export function TheoryPage({ trail, title, reportAs, children }: Props) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap gap-x-2 text-sm">
            {trail.map(({ href, label }) => (
              <li key={href} className="flex gap-x-2">
                <Link href={href} className="py-1 font-semibold text-olive-dark underline">
                  {label}
                </Link>
                <span aria-hidden="true" className="py-1">
                  ›
                </span>
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="text-2xl font-bold break-words text-olive-dark sm:text-3xl">{title}</h1>
      </div>
      {children}
      {reportAs && (
        <p className="text-sm">
          These notes are not yet reviewed by a teacher.{" "}
          <a
            href={theoryReportUrl(reportAs)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-olive-dark underline"
          >
            Report a mistake
            <span className="sr-only"> (opens in a new tab)</span>
          </a>{" "}
          on GitHub. You need a free account, and reports are public.
        </p>
      )}
    </div>
  );
}
