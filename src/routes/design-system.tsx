import { createFileRoute } from "@tanstack/react-router";
import { Heart, Search, ShoppingBag, Sparkles, Ticket } from "lucide-react";

import { Shell, SolPageHero, SolPageShell, SolSection } from "@/components/home3/shell";
import { SITE_URL } from "@/config/site";

const TITLE = "Design System Solaris | EconomizAI";
const DESCRIPTION =
  "Referência viva do design system Solaris do EconomizAI: paleta, tipografia, superfícies, pílulas e tickets.";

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
    usage: "CTAs principais, selos de oferta e destaques",
  },
  {
    name: "Tinta Marinho",
    token: "--foreground / --ink",
    className: "bg-foreground",
    usage: "Títulos, textos e pílulas secundárias escuras",
  },
  {
    name: "Lavanda",
    token: "--background / --lav",
    className: "bg-background border-b border-border",
    usage: "Fundo base de todas as páginas",
  },
  {
    name: "Cartão Branco",
    token: "--card",
    className: "bg-card border-b border-border",
    usage: "Superfícies elevadas sol-card e sol-ticket",
  },
  {
    name: "Azul Royal",
    token: "--accent / --royal",
    className: "bg-accent",
    usage: "Links de conta e acentos frios",
  },
  {
    name: "Economia",
    token: "--saving",
    className: "bg-saving",
    usage: "Ganhos e selos de verificação",
  },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-14 first:mt-0">
      <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-foreground">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

/**
 * Página de referência do design system "Solaris" (identidade oficial do EconomizAI).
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
            Laranja saturado de ação, tinta azul-marinho, fundo lavanda claro, cartões brancos com
            raio generoso e tipografia geométrica Poppins. Todas as páginas herdam o tema via{" "}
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
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {SWATCHES.map((swatch) => (
                <li key={swatch.token} className="sol-card overflow-hidden">
                  <div className={`h-24 w-full ${swatch.className}`} />
                  <div className="p-5">
                    <p className="text-base font-extrabold text-foreground">{swatch.name}</p>
                    <p className="mt-0.5 font-mono text-xs text-primary">{swatch.token}</p>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {swatch.usage}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Tipografia">
            <div className="sol-card p-6 sm:p-8">
              <p className="text-[clamp(2rem,6vw,4rem)] font-extrabold leading-none tracking-[-0.04em] text-foreground">
                Pesquise primeiro.
              </p>
              <p className="mt-1 text-[clamp(2rem,6vw,4rem)] font-extrabold leading-none tracking-[-0.04em] text-primary">
                Compare na loja.
              </p>
              <p className="mt-5 max-w-prose text-sm leading-relaxed text-muted-foreground">
                Poppins ExtraBold (800) para títulos com tracking fechado (<code>-0.035em</code>) e
                sem serifa; corpo em peso 400–600 com contraste alto sobre fundo lavanda ou cartão
                branco.
              </p>
            </div>
          </Section>

          <Section title="Ações e filtros">
            <div className="sol-card flex flex-wrap items-center gap-3 p-6 sm:p-8">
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
            <div className="grid gap-6 lg:grid-cols-3">
              <article className="sol-card sol-card-hover p-6">
                <span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
                  sol-card
                </span>
                <p className="mt-4 text-xl font-extrabold text-foreground">Cartão branco</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Raio de 2rem, fundo branco puro e sombra difusa azulada. Unidade base de ofertas,
                  filtros e formulários.
                </p>
              </article>

              <article className="sol-band rounded-[2rem] p-6 shadow-lift">
                <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-white">
                  sol-band
                </span>
                <p className="mt-4 text-xl font-extrabold text-white">Faixa de destaque</p>
                <p className="mt-2 text-sm leading-relaxed text-white/85">
                  Gradiente laranja de alto contraste usado em banners de campanha, blocos de
                  créditos e rodapé.
                </p>
              </article>

              <article className="sol-ticket flex flex-col gap-3 p-6">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                  <Ticket className="size-3.5 text-primary" aria-hidden />
                  sol-ticket
                </span>
                <p className="text-2xl font-extrabold tracking-[-0.03em] text-primary">15% OFF</p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Recorte lateral circular alinhado ao fundo lavanda, exclusivo para cupons.
                </p>
              </article>
            </div>
          </Section>
        </Shell>
      </SolSection>
    </SolPageShell>
  );
}
