import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LifeBuoy, Mail, Search, X } from "lucide-react";

import { Shell, SolHeading, SolPageHero, SolPageShell, SolSection } from "@/components/home3/shell";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FAQ_CATEGORIES, FAQ_ENTRIES, type FaqCategory, type FaqEntry } from "@/data/faq";
import { normalizeText } from "@/domain/products/filters";
import { cn } from "@/lib/utils";

import { SITE_URL } from "@/config/site";

/** Filtro local: combina termo normalizado (sem acento/caixa) e categoria. */
function filterFaq(
  entries: readonly FaqEntry[],
  term: string,
  category: FaqCategory | null,
): FaqEntry[] {
  const normalizedTerm = normalizeText(term);

  return entries.filter((entry) => {
    if (category && entry.category !== category) return false;
    if (!normalizedTerm) return true;

    const index = normalizeText(`${entry.question} ${entry.answer} ${entry.category}`);
    return index.includes(normalizedTerm);
  });
}

export const Route = createFileRoute("/ajuda")({
  head: () => {
    const title = "Central de ajuda | EconomizAI";
    const description =
      "Respostas sobre conta, créditos demonstrativos, buscas nas lojas, catálogo e privacidade no EconomizAI.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `${SITE_URL}/ajuda` },
        { property: "og:image", content: `${SITE_URL}/og-descontai.jpg` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: `${SITE_URL}/og-descontai.jpg` },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/ajuda` }],
    };
  },
  component: HelpCenterPage,
});

function HelpCenterPage() {
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState<FaqCategory | null>(null);

  const results = useMemo(() => filterFaq(FAQ_ENTRIES, term, category), [term, category]);
  const hasFilters = term.trim().length > 0 || category !== null;

  function clearFilters() {
    setTerm("");
    setCategory(null);
  }

  return (
    <SolPageShell>
      <SolPageHero
        eyebrow="Suporte"
        title="Central de ajuda"
        description="Respostas sobre o catálogo demonstrativo, buscas nas lojas e recursos que ainda não estão ativos."
      />

      <SolSection className="pt-4" aria-labelledby="perguntas-frequentes">
        <Shell>
          <SolHeading
            eyebrow="Perguntas frequentes"
            title={<span id="perguntas-frequentes">Encontre sua resposta</span>}
            description="Busque por palavra-chave ou filtre por categoria. A busca acontece localmente, sem enviar nada para servidores."
          />

          {/* Busca local */}
          <div className="sol-card mt-8 max-w-2xl rounded-full p-2">
            <label htmlFor="faq-search" className="sr-only">
              Buscar nas perguntas frequentes
            </label>
            <div className="flex items-center gap-3 rounded-full bg-secondary px-5">
              <Search
                className="size-5 shrink-0 text-muted-foreground"
                strokeWidth={2}
                aria-hidden
              />
              <input
                id="faq-search"
                type="search"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="Ex.: créditos, cupom, entrega"
                maxLength={120}
                className="min-h-12 w-full bg-transparent text-sm font-medium text-foreground outline-none placeholder:text-muted-foreground"
              />
            </div>
          </div>

          {/* Categorias */}
          <div
            className="mt-6 flex flex-wrap gap-2"
            role="group"
            aria-label="Filtrar por categoria"
          >
            <button
              type="button"
              onClick={() => setCategory(null)}
              aria-pressed={category === null}
              className={cn("sol-chip text-xs", category === null && "sol-chip-active")}
            >
              Todas
            </button>
            {FAQ_CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                aria-pressed={category === item}
                className={cn("sol-chip text-xs", category === item && "sol-chip-active")}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <p className="text-xs font-semibold text-muted-foreground" aria-live="polite">
              {results.length}{" "}
              {results.length === 1 ? "pergunta encontrada" : "perguntas encontradas"}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-primary transition-colors hover:underline"
              >
                <X className="size-3.5" strokeWidth={2.2} aria-hidden />
                Limpar filtros
              </button>
            ) : null}
          </div>

          {results.length > 0 ? (
            <div className="sol-card mt-6 px-6 py-2 sm:px-8">
              <Accordion type="single" collapsible>
                {results.map((entry) => (
                  <AccordionItem
                    key={entry.id}
                    value={entry.id}
                    className="border-border last:border-b-0"
                  >
                    <AccordionTrigger className="min-h-14 py-5 text-left text-sm font-bold text-foreground hover:no-underline">
                      <span className="pr-4">
                        <span className="block text-[0.7rem] font-bold uppercase tracking-[0.18em] text-primary">
                          {entry.category}
                        </span>
                        <span className="mt-1 block">{entry.question}</span>
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="max-w-[70ch] pb-5 text-sm leading-relaxed text-pretty text-muted-foreground">
                      {entry.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          ) : (
            <div className="sol-card mt-6 p-10 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                <LifeBuoy className="size-6" strokeWidth={2} aria-hidden />
              </span>
              <h3 className="mt-5 text-xl font-extrabold tracking-[-0.02em] text-foreground">
                Nenhuma resposta encontrada
              </h3>
              <p className="mx-auto mt-2 max-w-[46ch] text-sm leading-relaxed text-muted-foreground">
                Tente outra palavra-chave. O formulário de contato é demonstrativo e não encaminha
                mensagens.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={clearFilters} className="sol-pill-ghost text-sm">
                  Limpar filtros
                </button>
                <Link to="/contato" className="sol-pill text-sm">
                  <Mail className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
                  Ver formulário de contato
                </Link>
              </div>
            </div>
          )}
        </Shell>
      </SolSection>

      <SolSection className="pt-0">
        <Shell>
          <div className="sol-band flex flex-col gap-6 rounded-[2.5rem] p-[clamp(1.75rem,4vw,3rem)] shadow-lift sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-white sm:text-3xl">
                Não encontrou o que precisava?
              </h2>
              <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-white/85">
                O formulário de contato é apenas uma demonstração e não envia mensagens. Nunca
                informe senhas ou dados de cartão.
              </p>
            </div>
            <Link to="/contato" className="sol-pill-ink shrink-0 text-sm">
              <Mail className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
              Ir para contato
            </Link>
          </div>
        </Shell>
      </SolSection>
    </SolPageShell>
  );
}
