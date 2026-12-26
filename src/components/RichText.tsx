const MARKS = /(`[^`]+`|\*\*(?=\S).+?(?<=\S)\*\*)/;

/** Text from the study notes, where **bold** marks a term and `code` marks code. */
export function RichText({ text }: { text: string }) {
  return text.split(MARKS).map((part, index) => {
    if (index % 2 === 0) return part;
    return part.startsWith("`") ? (
      <code key={index} className="rounded bg-sage/30 px-1 font-mono text-[0.9em] break-words">
        {part.slice(1, -1)}
      </code>
    ) : (
      <strong key={index}>{part.slice(2, -2)}</strong>
    );
  });
}
