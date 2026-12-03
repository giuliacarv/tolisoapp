import type { ReactNode } from "react";

import { FileWarning } from "lucide-react";

import { Shell, SolPageHero, SolPageShell } from "@/components/home3/shell";
import { cn } from "@/lib/utils";

export const LEGAL_DRAFT_NOTICE =
  "Documento provisório para revisão jurídica antes do lançamento público.";

export interface LegalSection {
  id: string;
  title: string;
  /** Parágrafos do corpo da seção. */
  body?: string[];
  /** Itens em lista, quando fizer sentido enumerar. */
  bullets?: string[];
  /** Conteúdo livre adicional (tabelas, avisos, etc.). */
  extra?: ReactNode;
}

export interface LegalPageProps {
  eyebrow: string;
  title: string;
  description: string;
  /** Data exibida como referência da versão do documento. */
  updatedAt: string;
  sections: LegalSection[];
  /** Bloco opcional exibido antes das seções (ex.: destaque de divulgação). */
  intro?: ReactNode;
  children?: ReactNode;
}

/**
 * Layout comum Solaris das páginas legais: cabeçalho editorial, aviso de
 * documento provisório, índice navegável em cartão branco e seções de leitura.
 */
export function LegalPage({
  eyebrow,
  title,
  description,
  updatedAt,
  sections,
  intro,
  children,
}: LegalPageProps) {
  return (
    <SolPageShell>
      <SolPageHero eyebrow={eyebrow} title={title} description={description}>
        <span className="inline-flex items-center rounded-full bg-card px-4 py-2 text-xs font-bold text-muted-foreground shadow-soft">
          Versão de referência: {updatedAt}
        </span>
      </SolPageHero>

      <section className="pb-[clamp(3.5rem,7vw,6rem)] pt-2">
        <Shell>
          <LegalDraftNotice />

          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-10">
            <nav aria-label="Nesta página" className="lg:sticky lg:top-28 lg:self-start">
              <div className="sol-card p-5">
                <h2 className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Nesta página
                </h2>
                <ol className="mt-3 space-y-1">
                  {sections.map((section, index) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="inline-flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 text-xs font-semibold leading-snug text-muted-foreground transition-colors hover:bg-secondary hover:text-primary"
                      >
                        <span className="font-extrabold tabular-nums text-primary">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0">{section.title}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            </nav>

            <div className="min-w-0">
              {intro ? <div className="mb-8">{intro}</div> : null}

              <div className="sol-card space-y-10 p-6 sm:p-10">
                {sections.map((section, index) => (
                  <section
                    key={section.id}
                    id={section.id}
                    aria-labelledby={`${section.id}-titulo`}
                    className="scroll-mt-28 border-b border-border pb-10 last:border-b-0 last:pb-0"
                  >
                    <h2
                      id={`${section.id}-titulo`}
                      className="flex flex-wrap items-center gap-3 text-xl font-extrabold tracking-[-0.02em] text-balance text-foreground sm:text-2xl"
                    >
                      <span className="inline-grid size-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-xs font-extrabold tabular-nums text-[var(--sol-strong)]">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>{section.title}</span>
                    </h2>

                    {section.body?.map((paragraph) => (
                      <p
                        key={paragraph.slice(0, 40)}
                        className="mt-4 max-w-[70ch] text-sm leading-[1.8] text-pretty text-muted-foreground"
                      >
                        {paragraph}
                      </p>
                    ))}

                    {section.bullets?.length ? (
                      <ul className="mt-5 max-w-[70ch] space-y-3">
                        {section.bullets.map((item) => (
                          <li
                            key={item.slice(0, 40)}
                            className="flex gap-3 text-sm leading-[1.8] text-muted-foreground"
                          >
                            <span
                              aria-hidden
                              className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-primary"
                            />
                            <span className="min-w-0">{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {section.extra ? <div className="mt-6">{section.extra}</div> : null}
                  </section>
                ))}
              </div>

              {children}
            </div>
          </div>
        </Shell>
      </section>
    </SolPageShell>
  );
}

/** Aviso obrigatório no topo de todas as páginas legais. */
export function LegalDraftNotice({ className }: { className?: string }) {
  return (
    <div
      role="note"
      className={cn(
        "sol-card flex items-start gap-3.5 border border-primary/25 p-5 sm:p-6",
        className,
      )}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
        <FileWarning className="size-5" strokeWidth={2.2} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-bold text-foreground">{LEGAL_DRAFT_NOTICE}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Este texto é informativo, foi escrito em linguagem simples e não constitui aconselhamento
          jurídico definitivo. Ele ainda será revisado por profissional habilitado e poderá mudar
          integralmente antes da abertura ao público.
        </p>
      </div>
    </div>
  );
}
