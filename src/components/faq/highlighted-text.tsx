import { Fragment } from "react";

import { splitHighlightSegments } from "@/domain/faq/faq-filters";

export interface HighlightedTextProps {
  text: string;
  term: string;
}

/**
 * Destaca termos buscados com `<mark>` sem HTML bruto e respeitando acentos.
 * Quando o termo está vazio, renderiza apenas o texto puro.
 */
export function HighlightedText({ text, term }: HighlightedTextProps) {
  const segments = splitHighlightSegments(text, term);
  if (segments.length <= 1 && !segments[0]?.highlighted) {
    return <>{text}</>;
  }

  return (
    <>
      {segments.map((segment, index) =>
        segment.highlighted ? (
          <mark
            key={`${index}-${segment.text}`}
            className="rounded-[4px] bg-[var(--pop)] px-0.5 text-[var(--on-pop)]"
          >
            {segment.text}
          </mark>
        ) : (
          <Fragment key={`${index}-${segment.text}`}>{segment.text}</Fragment>
        ),
      )}
    </>
  );
}
