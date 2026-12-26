import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RichText } from "@/components/RichText";
import { TheoryBlocks } from "@/components/TheoryBlocks";
import { TheoryPage } from "@/components/TheoryPage";
import { MarkAsRead } from "@/components/TheoryProgress";
import { TheoryQuiz } from "@/components/TheoryQuiz";
import { BOOKS, getBook, theoryId } from "@/lib/theory";

type Props = PageProps<"/theory/[book]/[chapter]">;

export const dynamicParams = false;

export function generateStaticParams() {
  return BOOKS.flatMap((book) => book.chapters.map((chapter) => ({ book: book.slug, chapter: chapter.slug })));
}

async function find(params: Props["params"]) {
  const { book: bookSlug, chapter: slug } = await params;
  const book = getBook(bookSlug);
  const index = book?.chapters.findIndex((chapter) => chapter.slug === slug) ?? -1;
  return book && index >= 0 ? { book, index, chapter: book.chapters[index] } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await find(params);
  return { title: found?.chapter.title, description: found?.chapter.objectives };
}

export default async function Page({ params }: Props) {
  const found = await find(params);
  if (!found) notFound();
  const { book, index, chapter } = found;
  const id = theoryId(book.slug, chapter.slug);
  const previous = book.chapters[index - 1];
  const next = book.chapters[index + 1] ?? { slug: "revision", title: "Final revision sheet" };
  // Roman Urdu comes right after the opening explanation, before the tables and examples.
  const firstExtra = chapter.blocks.findIndex((block) => block.type !== "text");
  const split = firstExtra < 0 ? chapter.blocks.length : firstExtra;

  return (
    <TheoryPage
      trail={[
        { href: "/theory", label: "Theory" },
        { href: `/theory/${book.slug}`, label: book.title },
      ]}
      title={`${index + 1}. ${chapter.title}`}
      reportAs={`${book.title} > ${index + 1}. ${chapter.title}`}
    >
      <p>
        <strong>You will learn to:</strong> <RichText text={chapter.objectives} />
      </p>

      <section className="card space-y-4" aria-labelledby="explanation-heading">
        <h2 id="explanation-heading" className="text-xl font-bold text-olive-dark">
          Explanation
        </h2>
        <TheoryBlocks blocks={chapter.blocks.slice(0, split)} />
        <div className="space-y-1 rounded-xl border-l-4 border-olive bg-sage/20 p-4">
          <h3 className="font-bold text-olive-dark" lang="ur-Latn">
            Asaan alfaaz mein (Roman Urdu)
          </h3>
          <p lang="ur-Latn" className="leading-relaxed break-words">
            <RichText text={chapter.urdu} />
          </p>
        </div>
        <TheoryBlocks blocks={chapter.blocks.slice(split)} />
      </section>

      <section className="card space-y-3" aria-labelledby="points-heading">
        <h2 id="points-heading" className="text-xl font-bold text-olive-dark">
          Key points
        </h2>
        <ul className="list-disc space-y-1 pl-5 break-words">
          {chapter.keyPoints.map((point) => (
            <li key={point}>
              <RichText text={point} />
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-3 border-bad" aria-labelledby="mistakes-heading">
        <h2 id="mistakes-heading" className="text-xl font-bold text-bad">
          Common mistakes in MCQs
        </h2>
        <ul className="space-y-2 break-words">
          {chapter.mistakes.map((mistake) => (
            <li key={mistake} className="flex gap-2">
              <span aria-hidden="true" className="font-bold text-bad">
                ✕
              </span>
              <span className="min-w-0">
                <RichText text={mistake} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-4" aria-labelledby="quiz-heading">
        <h2 id="quiz-heading" className="text-xl font-bold text-olive-dark">
          Check yourself
        </h2>
        <TheoryQuiz key={id} id={id} questions={chapter.questions} />
      </section>

      <MarkAsRead id={id} />
      <nav aria-label="Chapters" className="flex flex-wrap justify-between gap-2">
        {previous && (
          <Link href={`/theory/${theoryId(book.slug, previous.slug)}`} className="btn btn-secondary">
            ← {previous.title}
          </Link>
        )}
        <Link href={`/theory/${theoryId(book.slug, next.slug)}`} className="btn btn-secondary ml-auto">
          {next.title} →
        </Link>
      </nav>
    </TheoryPage>
  );
}
