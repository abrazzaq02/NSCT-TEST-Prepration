import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TheoryPage } from "@/components/TheoryPage";
import { PractiseCourses } from "@/components/TheoryProgress";
import { TheoryQuiz } from "@/components/TheoryQuiz";
import { BOOKS, getBook, theoryId } from "@/lib/theory";

type Props = PageProps<"/theory/[book]/test">;

export const dynamicParams = false;

export function generateStaticParams() {
  return BOOKS.map((book) => ({ book: book.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Book test: ${getBook((await params).book)?.title}` };
}

export default async function Page({ params }: Props) {
  const book = getBook((await params).book);
  if (!book) notFound();
  return (
    <TheoryPage
      trail={[
        { href: "/theory", label: "Theory" },
        { href: `/theory/${book.slug}`, label: book.title },
      ]}
      title="Book test"
      reportAs={`${book.title} > Book test`}
    >
      <p>
        There is no clock. Keep this page open until you check your answers, because your choices are not saved before
        that.
      </p>
      <section className="card" aria-label="Questions">
        <TheoryQuiz id={theoryId(book.slug, "test")} questions={book.test} />
      </section>
      <PractiseCourses courses={book.courses} />
    </TheoryPage>
  );
}
