import type { Metadata } from "next";
import Link from "next/link";
import { ReadCount } from "@/components/TheoryProgress";
import { BOOKS, theoryId } from "@/lib/theory";

export const metadata: Metadata = {
  title: "Theory",
  description: "Study notes for the NSCT in English and Roman Urdu, with questions after every chapter.",
};

export default function Page() {
  const chapters = BOOKS.reduce((sum, book) => sum + book.chapters.length, 0);
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-olive-dark sm:text-3xl">Theory</h1>
        <p>
          Learn the ideas first, then solve the MCQs. {BOOKS.length} books and {chapters} short chapters, each in
          English and Roman Urdu with its own questions.
        </p>
      </div>
      <ol className="space-y-3">
        {BOOKS.map((book, index) => (
          <li key={book.slug} className="card space-y-1">
            <h2 className="text-lg font-bold">
              <Link href={`/theory/${book.slug}`} className="text-olive-dark underline">
                {index + 1}. {book.title}
              </Link>
            </h2>
            <p className="text-sm">
              <ReadCount ids={book.chapters.map((chapter) => theoryId(book.slug, chapter.slug))} />
            </p>
          </li>
        ))}
      </ol>
      <p className="text-sm">These are practice notes. They are not published or approved by HEC.</p>
    </div>
  );
}
