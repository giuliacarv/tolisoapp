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
 * documento provisório, índice lateral e uma coluna de leitura contínua.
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
        <span className="inline-flex items-center border-l-2 border-primary pl-3 text-xs font-semibold tracking-wide text-muted-foreground">
          Versão de referência: {updatedAt}
        </span>
      </SolPageHero>

      <section className="pb-[clamp(3.5rem,7vw,6rem)] pt-2">
        <Shell>
          <LegalDraftNotice />

          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:gap-16">
            <nav aria-label="Nesta página" className="lg:sticky lg:top-28 lg:self-start">
              <div className="border-t border-border pt-4">
                <h2 className="text-[0.68rem] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                  Nesta página
                </h2>
                <ol className="mt-4 space-y-0 border-l border-border">
                  {sections.map((section, index) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="group relative inline-flex min-h-11 w-full items-center gap-3 py-2 pl-4 pr-2 text-xs font-medium leading-snug text-muted-foreground transition-colors duration-200 hover:text-foreground"
                      >
                        <span className="absolute -left-px top-0 h-full w-0.5 origin-top scale-y-0 bg-primary transition-transform duration-200 group-hover:scale-y-100" />
                        <span className="font-display text-[0.68rem] tabular-nums text-primary">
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

              <div className="min-w-0">
                {sections.map((section, index) => (
                  <section
                    key={section.id}
                    id={section.id}
                    aria-labelledby={`${section.id}-titulo`}
                    className="scroll-mt-28 border-t border-border py-9 first:border-t-0 first:pt-0 last:pb-0 sm:py-11"
                  >
                    <h2
                      id={`${section.id}-titulo`}
                      className="flex flex-wrap items-baseline gap-x-4 gap-y-2 text-xl font-bold tracking-[-0.035em] text-balance text-foreground sm:text-[1.65rem]"
                    >
                      <span className="font-display text-sm font-semibold tabular-nums tracking-normal text-primary sm:text-base">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>{section.title}</span>
                    </h2>

                    {section.body?.map((paragraph) => (
                      <p
                        key={paragraph.slice(0, 40)}
                        className="mt-5 max-w-[68ch] text-[0.95rem] leading-[1.85] text-pretty text-muted-foreground sm:text-base"
                      >
                        {paragraph}
                      </p>
                    ))}

                    {section.bullets?.length ? (
                      <ul className="mt-5 max-w-[68ch] space-y-3.5">
                        {section.bullets.map((item) => (
                          <li
                            key={item.slice(0, 40)}
                            className="flex gap-3 text-[0.95rem] leading-[1.85] text-muted-foreground sm:text-base"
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
        "sol-card flex items-start gap-4 border-l-4 border-l-primary bg-secondary/45 p-5 sm:p-6",
        className,
      )}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        <FileWarning className="size-5" strokeWidth={2.2} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-bold leading-relaxed text-foreground sm:text-[0.95rem]">
          {LEGAL_DRAFT_NOTICE}
        </p>
        <p className="mt-1.5 max-w-[78ch] text-[0.8rem] leading-relaxed text-muted-foreground sm:text-sm">
          Este texto é informativo, foi escrito em linguagem simples e não constitui aconselhamento
          jurídico definitivo. Ele ainda será revisado por profissional habilitado e poderá mudar
          integralmente antes da abertura ao público.
        </p>
      </div>
    </div>
  );
}
