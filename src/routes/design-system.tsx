import { createFileRoute } from "@tanstack/react-router";
import { Heart, Search, ShoppingBag, Sparkles, Ticket } from "lucide-react";

import { Shell, SolPageHero, SolPageShell, SolSection } from "@/components/home3/shell";
import { SITE_URL } from "@/config/site";

const TITLE = "Design System Solaris | pescapromo.com";
const DESCRIPTION =
  "Referência viva do design system Solaris do pescapromo.com: paleta, tipografia, superfícies, pílulas e tickets.";

export const Route = createFileRoute("/design-system")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: `${SITE_URL}/design-system` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
  }),
  component: DesignSystemPage,
});

interface SwatchProps {
  name: string;
  token: string;
  className: string;
  usage: string;
}

const SWATCHES: readonly SwatchProps[] = [
  {
    name: "Laranja Solaris",
    token: "--primary / --sol",
    className: "bg-primary",
    usage: "Ações principais e sinais pontuais de economia",
  },
  {
    name: "Tinta Marinho",
    token: "--foreground / --ink",
    className: "bg-foreground",
    usage: "Títulos, navegação e superfícies de assinatura",
  },
  {
    name: "Papel quente",
    token: "--background / --paper",
    className: "bg-background border-b border-border",
    usage: "Base ampla para leitura e respiro entre seções",
  },
  {
    name: "Superfície elevada",
    token: "--card",
    className: "bg-card border-b border-border",
    usage: "Conteúdo agrupado, formulários e estados interativos",
  },
  {
    name: "Azul de interface",
    token: "--accent / --royal",
    className: "bg-accent",
    usage: "Links e sinais secundários de navegação",
  },
  {
    name: "Economia",
    token: "--saving",
    className: "bg-saving",
    usage: "Valores economizados e confirmação de estado",
  },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-20 first:mt-0">
      <div className="flex items-center gap-3">
        <span aria-hidden className="h-px w-8 bg-primary" />
        <h2 className="font-display text-2xl font-bold tracking-[-0.035em] text-foreground">
          {title}
        </h2>
      </div>
      <div className="mt-7">{children}</div>
    </section>
  );
}

/**
 * Página de referência do design system "Solaris" (identidade oficial do pescapromo.com).
 * Não indexável: serve como documentação visual viva.
 */
function DesignSystemPage() {
  return (
    <SolPageShell>
      <SolPageHero
        eyebrow={
          <>
            <Sparkles className="size-3.5" strokeWidth={2.2} aria-hidden />
            Design system oficial
          </>
        }
        title="Solaris"
        description={
          <>
            Papel quente, tinta azul-marinho e laranja preciso criam contraste sem ruído. A dupla
            Space Grotesk e DM Sans dão ritmo à leitura; superfícies, bordas e raios variam conforme
            a função. As páginas herdam o tema via{" "}
            <code className="rounded-lg bg-card px-2 py-0.5 text-xs font-bold text-foreground shadow-soft">
              theme-solaris
            </code>{" "}
            e{" "}
            <code className="rounded-lg bg-card px-2 py-0.5 text-xs font-bold text-foreground shadow-soft">
              SolPageShell
            </code>
            .
          </>
        }
      />

      <SolSection className="pt-4">
        <Shell>
          <Section title="Cores">
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {SWATCHES.map((swatch) => (
                <li
                  key={swatch.token}
                  className="overflow-hidden rounded-2xl border border-border bg-card transition-[transform,box-shadow] duration-300 ease-premium hover:-translate-y-1 hover:shadow-lift"
                >
                  <div className={`h-28 w-full ${swatch.className}`} />
                  <div className="p-5 sm:p-6">
                    <p className="font-display text-base font-bold tracking-[-0.02em] text-foreground">
                      {swatch.name}
                    </p>
                    <p className="mt-1 font-mono text-xs text-primary">{swatch.token}</p>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {swatch.usage}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Tipografia">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(17rem,0.75fr)]">
              <article className="relative isolate flex min-h-[19rem] flex-col justify-between overflow-hidden rounded-[1.75rem] bg-ink p-7 text-white sm:p-10">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-16 -top-24 -z-10 size-72 rounded-full border border-white/10"
                >
                  <span className="absolute inset-8 rounded-full border border-white/10" />
                  <span className="absolute inset-16 rounded-full border border-white/10" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
                  Display · Space Grotesk
                </span>
                <p className="mt-10 max-w-[14ch] font-display text-[clamp(2.3rem,6vw,5rem)] font-semibold leading-[1.04] tracking-[-0.025em]">
                  Tá barato ou ainda dá pra ficar mais barato?
                </p>
                <span className="mt-8 h-1 w-16 rounded-full bg-primary" aria-hidden />
              </article>
              <aside className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 sm:p-8">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Texto · DM Sans
                  </span>
                  <p className="mt-8 text-lg leading-relaxed text-foreground">
                    Clareza primeiro. O corpo mantém leitura confortável, contraste alto e largura
                    controlada em telas de todos os tamanhos.
                  </p>
                </div>
                <div className="mt-8 border-t border-border pt-5 text-sm text-muted-foreground">
                  <span className="font-mono text-xs text-primary">400–700</span>
                  <span className="mx-2 text-border">/</span>
                  pesos de leitura e interface
                </div>
              </aside>
            </div>
          </Section>

          <Section title="Ações e filtros">
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-6 sm:p-8">
              <button type="button" className="sol-pill text-sm">
                <ShoppingBag className="size-4" strokeWidth={2.2} aria-hidden />
                Ação principal
              </button>
              <button type="button" className="sol-pill-ink text-sm">
                Entrar
              </button>
              <button type="button" className="sol-pill-ghost text-sm">
                <Search className="size-4" strokeWidth={2.2} aria-hidden />
                Ação secundária
              </button>
              <button type="button" className="sol-chip sol-chip-active text-xs">
                Filtro ativo
              </button>
              <button type="button" className="sol-chip text-xs">
                <Heart className="size-4" strokeWidth={2} aria-hidden />
                Filtro inativo
              </button>
            </div>
          </Section>

          <Section title="Superfícies">
            <div className="grid gap-4 lg:grid-cols-3">
              <article className="sol-card sol-card-hover border border-border p-6 sm:p-7">
                <span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
                  sol-card
                </span>
                <p className="mt-5 font-display text-xl font-bold tracking-[-0.03em] text-foreground">
                  Superfície elevada
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Borda discreta e sombra baixa para agrupar conteúdo sem transformar cada bloco em
                  um cartão idêntico.
                </p>
              </article>

              <article className="sol-band relative isolate overflow-hidden rounded-[1.75rem] p-6 sm:p-7">
                <span
                  aria-hidden
                  className="pointer-events-none absolute -right-8 -top-10 -z-10 size-36 rounded-full border border-white/15"
                />
                <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-white">
                  sol-band
                </span>
                <p className="mt-5 font-display text-xl font-bold tracking-[-0.03em] text-white">
                  Faixa de destaque
                </p>
                <p className="mt-2 text-sm leading-relaxed text-white/85">
                  Contraste concentrado em um momento da página, com laranja reservado às ações e
                  sinais de energia.
                </p>
              </article>

              <article className="sol-ticket flex flex-col gap-3 p-6 sm:p-7">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                  <Ticket className="size-3.5 text-primary" aria-hidden />
                  sol-ticket
                </span>
                <p className="font-display text-2xl font-bold tracking-[-0.04em] text-primary">
                  15% OFF
                </p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Recorte lateral que diferencia uma peça utilitária sem quebrar a linguagem do
                  conjunto.
                </p>
              </article>
            </div>
          </Section>
        </Shell>
      </SolSection>
    </SolPageShell>
  );
}
