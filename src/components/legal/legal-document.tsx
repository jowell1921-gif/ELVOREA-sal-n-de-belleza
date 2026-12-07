import type { ReactNode } from "react";

import { PENDING_PATTERN } from "@/content/legal";
import type { LegalBlock, LegalSection } from "@/content/legal-texts";

/** Resalta los datos pendientes («[Pendiente: …]») para que se vean a simple vista. */
function withPending(text: string): ReactNode {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(PENDING_PATTERN)) {
    const index = match.index;
    if (index > last) parts.push(text.slice(last, index));
    parts.push(
      <mark key={index} className="bg-champagne/40 text-ink rounded-sm px-1 font-medium">
        {match[0]}
      </mark>,
    );
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string") return <p>{withPending(block)}</p>;

  if ("list" in block) {
    return (
      <ul className="list-disc space-y-1.5 pl-5">
        {block.list.map((item) => (
          <li key={item}>{withPending(item)}</li>
        ))}
      </ul>
    );
  }

  const { caption, head, rows } = block.table;
  return (
    <>
      {/* Móvil: cada fila como ficha, sin desplazamiento horizontal. */}
      <ul aria-label={caption} className="space-y-3 md:hidden">
        {rows.map((row) => (
          <li
            key={row.join("|")}
            className="border-ink/15 space-y-2 rounded-sm border p-4 text-[0.9375rem]"
          >
            {row.map((cell, index) => (
              <p key={head[index]}>
                <span className="text-ink-soft block text-sm">{head[index]}</span>
                <span className={index === 0 ? "font-semibold" : undefined}>{cell}</span>
              </p>
            ))}
          </li>
        ))}
      </ul>
      <table className="hidden w-full border-collapse text-left text-[0.9375rem] md:table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-ink/30 border-b">
            {head.map((cell) => (
              <th key={cell} scope="col" className="py-3 pr-4 font-semibold">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join("|")} className="border-ink/15 border-b align-top">
              {row.map((cell, index) => (
                <td key={head[index]} className="py-3 pr-4">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export function LegalDocument({ sections }: { sections: LegalSection[] }) {
  return (
    <div className="space-y-12">
      {sections.map((section) => (
        <section key={section.heading}>
          <h2 className="text-subtitle">{section.heading}</h2>
          <div className="text-ink/90 mt-4 space-y-4">
            {section.blocks.map((block, index) => (
              <Block key={index} block={block} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
