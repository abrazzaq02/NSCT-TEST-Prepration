import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TheoryPage } from "@/components/TheoryPage";
import { ContinueReading, PractiseCourses, TheoryStatus } from "@/components/TheoryProgress";
import { BOOKS, getBook, theoryId } from "@/lib/theory";

export const dynamicParams = false;

export function generateStaticParams() {
  return BOOKS.map((book) => ({ book: book.slug }));
}

export async function generateMetadata({ params }: PageProps<"/theory/[book]">): Promise<Metadata> {
  return { title: getBook((await params).book)?.title };
}

export default async function Page({ params }: PageProps<"/theory/[book]">) {
  const book = getBook((await params).book);
  if (!book) notFound();
  const extras = [
    { slug: "revision", title: "Final revision sheet" },
    { slug: "test", title: `Book test: ${book.test.length} questions` },
  ];
  return (
    <TheoryPage trail={[{ href: "/theory", label: "Theory" }]} title={book.title}>
      <section className="card space-y-4" aria-label="About this book">
        <p>{book.introEn}</p>
        <p lang="ur-Latn" className="border-l-4 border-olive pl-3">
          {book.introUr}
        </p>
        <ContinueReading
          chapters={book.chapters.map(({ slug, title }) => ({ id: theoryId(book.slug, slug), title }))}
        />
      </section>
      <section className="card" aria-labelledby="chapters-heading">
        <h2 id="chapters-heading" className="text-xl font-bold text-olive-dark">
          Chapters
        </h2>
        <ol className="mt-2 divide-y divide-sage/50">
          {[...book.chapters, ...extras].map(({ slug, title }, index) => (
            <li key={slug} className="flex items-center justify-between gap-3">
              <Link
                href={`/theory/${theoryId(book.slug, slug)}`}
                className="flex min-h-11 min-w-0 items-center font-semibold text-olive-dark underline"
              >
                {index < book.chapters.length ? `${index + 1}. ${title}` : title}
              </Link>
              <TheoryStatus id={theoryId(book.slug, slug)} />
            </li>
          ))}
        </ol>
      </section>
      <PractiseCourses courses={book.courses} />
    </TheoryPage>
  );
}
