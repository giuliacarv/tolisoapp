import { useState } from "react";
export const affiliateActionClass =
  "inline-flex min-h-9 items-center rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary/70 disabled:opacity-50";

export function AffiliateLinkActions({ href }: { href: string }) {
  const [feedback, setFeedback] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(href);
      setFeedback("Link copiado.");
    } catch {
      setFeedback("Não foi possível copiar. Selecione a URL no campo acima.");
    }
  }
  return (
    <>
      <button type="button" className={affiliateActionClass} onClick={() => void copy()}>
        Copiar link
      </button>
      <a className={affiliateActionClass} href={href} target="_blank" rel="noopener noreferrer">
        Abrir link
      </a>
      {feedback ? (
        <span role="status" className="text-xs text-muted-foreground">
          {feedback}
        </span>
      ) : null}
    </>
  );
}
