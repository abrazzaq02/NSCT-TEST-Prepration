import { RichText } from "@/components/RichText";
import type { TheoryBlock } from "@/lib/types";

export function TheoryBlocks({ blocks }: { blocks: TheoryBlock[] }) {
  return blocks.map((block, index) => <Block key={index} block={block} />);
}

function Block({ block }: { block: TheoryBlock }) {
  switch (block.type) {
    case "text":
      return (
        <p className="leading-relaxed break-words">
          <RichText text={block.text} />
        </p>
      );
    case "heading":
      return <h3 className="pt-2 text-lg font-bold break-words text-olive-dark">{block.text}</h3>;
    case "formula":
      return (
        <ul aria-label="Formulas" className="space-y-1 rounded-xl border border-sage bg-sage/20 p-4 font-semibold">
          {block.lines.map((line) => (
            <li key={line} className="break-words">
              {line}
            </li>
          ))}
        </ul>
      );
    case "table":
      return (
        <div tabIndex={0} role="group" aria-label={`Table: ${block.head.join(", ")}`} className="overflow-x-auto">
          <table className="w-full border-collapse bg-white text-left text-sm">
            <thead className="bg-olive-dark text-card">
              <tr>
                {block.head.map((cell, index) => (
                  <th key={index} scope="col" className="border border-sage px-3 py-2">
                    <RichText text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, index) => (
                <tr key={index} className="even:bg-sage/15">
                  {row.map((cell, column) => (
                    <td key={column} className="border border-sage px-3 py-2 align-top">
                      <RichText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "code":
      return (
        <figure>
          <figcaption className="mb-1 text-sm font-medium text-olive-dark">{block.language}</figcaption>
          <pre
            tabIndex={0}
            aria-label={`${block.language} code`}
            className="overflow-x-auto rounded-xl border border-sage bg-white p-3 font-mono text-sm leading-relaxed"
          >
            <code>{block.code}</code>
          </pre>
        </figure>
      );
  }
}
