import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RichText } from "@/components/RichText";
import { TheoryPage } from "@/components/TheoryPage";
import { MarkAsRead } from "@/components/TheoryProgress";
import { BOOKS, getBook, theoryId } from "@/lib/theory";

type Props = PageProps<"/theory/[book]/revision">;

export const dynamicParams = false;

export function generateStaticParams() {
  return BOOKS.map((book) => ({ book: book.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Revision: ${getBook((await params).book)?.title}` };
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
      title="Final revision sheet"
      reportAs={`${book.title} > Final revision sheet`}
    >
      <ul className="card list-disc space-y-2 pl-9 break-words sm:pl-10">
        {book.revision.map((point) => (
          <li key={point}>
            <RichText text={point} />
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <MarkAsRead id={theoryId(book.slug, "revision")} />
        <Link href={`/theory/${book.slug}/test`} className="btn btn-secondary">
          Take the book test →
        </Link>
      </div>
    </TheoryPage>
  );
}
