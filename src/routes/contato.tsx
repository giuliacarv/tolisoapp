import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, HelpCircle, MessageSquareOff, ShieldCheck } from "lucide-react";

import { brand } from "@/components/brand/assets";
import { FAQ_ACCENT_BADGE, FAQ_CATEGORY_ICON } from "@/components/faq/faq-category-styles";
import { Shell, SolPageShell } from "@/components/home3/shell";
import { SITE_NAME, SITE_URL } from "@/config/site";
import { FAQ_CATEGORIES, FAQ_CATEGORY_META, FAQ_ENTRIES } from "@/data/faq";
import { cn } from "@/lib/utils";

const TITLE = `Contato | ${SITE_NAME}`;
const DESCRIPTION =
  "Consulte a Central de ajuda enquanto nosso atendimento ainda não está disponível.";

const CATEGORY_COUNTS = Object.fromEntries(
  FAQ_CATEGORIES.map((category) => [
    category,
    FAQ_ENTRIES.filter((entry) => entry.category === category).length,
  ]),
) as Record<(typeof FAQ_CATEGORIES)[number], number>;

export const Route = createFileRoute("/contato")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: `${SITE_URL}/contato` },
      { property: "og:image", content: `${SITE_URL}/og-descontai.jpg` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: `${SITE_URL}/og-descontai.jpg` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/contato` }],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <SolPageShell>
      <div className="tl pb-4 pt-3 lg:pt-2">
        {/* Hero honesto sobre o estado do atendimento */}
        <section aria-labelledby="contato-titulo">
          <Shell className="!px-3 lg:!px-0">
            <div className="relative overflow-hidden rounded-[30px] bg-[var(--ink)] px-5 py-7 text-[var(--surface)] sm:px-8 sm:py-10 lg:rounded-[40px] lg:px-12 lg:py-14">
              <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_240px]">
                <div className="min-w-0">
                  <nav aria-label="Navegação estrutural" className="mb-3">
                    <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0 text-xs font-semibold text-[var(--tint)]">
                      <li>
                        <Link
                          to="/"
                          className="inline-flex min-h-8 items-center text-[var(--tint)] underline-offset-4 hover:underline"
                        >
                          Início
                        </Link>
                      </li>
                      <li aria-hidden="true">
                        <ChevronRight className="size-3.5 opacity-80" />
                      </li>
                      <li aria-current="page" className="font-bold text-[var(--surface)]">
                        Contato
                      </li>
                    </ol>
                  </nav>

                  <span className="inline-flex items-center gap-2 rounded-full bg-[var(--brand)] px-3.5 py-1.5 text-xs font-bold text-[var(--on-brand)]">
                    <MessageSquareOff className="size-3.5 shrink-0" aria-hidden />
                    Contato
                  </span>

                  <h1
                    id="contato-titulo"
                    className="disp m-0 mt-4 max-w-[16ch] text-[34px] leading-[0.94] text-[var(--surface)] sm:text-[48px] lg:text-[64px]"
                  >
                    Nosso atendimento ainda não está disponível por aqui.
                  </h1>

                  <p className="m-0 mt-4 max-w-[54ch] text-[15px] leading-relaxed text-[var(--tint)] sm:text-[17px]">
                    Enquanto preparamos o canal de atendimento, consulte a Central de ajuda para
                    tirar dúvidas sobre o PescaOferta.
                  </p>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <Link to="/ajuda" className="tl-btn tl-btn--pop">
                      Ver perguntas frequentes
                      <ArrowRight className="size-4 shrink-0" strokeWidth={2.4} aria-hidden />
                    </Link>
                    <Link
                      to="/como-funciona"
                      className="tl-btn !bg-[var(--brand)] !text-[var(--on-brand)]"
                    >
                      Como funciona
                    </Link>
                  </div>
                </div>

                <div className="hidden flex-col items-center justify-center lg:flex">
                  <div className="flex size-[220px] items-center justify-center rounded-[34px] bg-[var(--brand-deep)] p-5">
                    <img src={brand.lisoSacouNeg} alt="" className="size-full object-contain" />
                  </div>
                </div>
              </div>
            </div>
          </Shell>
        </section>

        {/* Atalhos diretos por assunto para o FAQ */}
        <section className="pt-8 lg:pt-12" aria-labelledby="contato-atalhos-faq">
          <Shell className="!px-3 lg:!px-0">
            <div className="flex flex-wrap items-end justify-between gap-3 px-1 lg:px-0">
              <div>
                <p className="m-0 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">
                  <HelpCircle className="size-3.5" aria-hidden /> Central de ajuda
                </p>
                <h2
                  id="contato-atalhos-faq"
                  className="disp m-0 mt-1 text-[28px] leading-[0.95] sm:text-[38px]"
                >
                  Encontre sua resposta.
                </h2>
                <p className="m-0 mt-2 max-w-[56ch] text-sm leading-relaxed text-[var(--ink-soft)] sm:text-[15px]">
                  Escolha um assunto abaixo para ir direto às respostas sobre ofertas, cupons,
                  créditos, conta e compras nas lojas.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-3 lg:gap-4">
              {FAQ_CATEGORIES.map((category) => {
                const meta = FAQ_CATEGORY_META[category];
                const Icon = FAQ_CATEGORY_ICON[category];
                const count = CATEGORY_COUNTS[category];

                return (
                  <Link
                    key={category}
                    to="/ajuda"
                    search={{ categoria: category }}
                    className="group flex min-w-0 flex-col justify-between gap-4 rounded-[26px] bg-[var(--surface)] p-5 text-[var(--ink)] no-underline shadow-[inset_0_0_0_1.5px_var(--line)] transition-all hover:-translate-y-0.5 hover:shadow-[inset_0_0_0_2px_var(--ink)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={cn(
                          "grid size-11 shrink-0 place-items-center rounded-[15px]",
                          FAQ_ACCENT_BADGE[meta.accent],
                        )}
                      >
                        <Icon className="size-5" strokeWidth={2.2} aria-hidden />
                      </span>
                      <span className="inline-flex min-h-7 items-center rounded-full bg-[var(--tint)] px-2.5 text-xs font-extrabold text-[var(--ink)]">
                        {count} {count === 1 ? "dúvida" : "dúvidas"}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <h3 className="m-0 text-base font-extrabold leading-snug text-[var(--ink)]">
                        {category}
                      </h3>
                      <p className="m-0 mt-1 text-sm leading-relaxed text-[var(--ink-soft)]">
                        {meta.summary}
                      </p>
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--brand)] group-hover:underline">
                      Abrir perguntas de {meta.shortLabel}
                      <ArrowRight className="size-3.5 shrink-0" aria-hidden />
                    </span>
                  </Link>
                );
              })}
            </div>
          </Shell>
        </section>

        {/* Aviso rápido de segurança e compras */}
        <section className="pt-8 lg:pt-10" aria-labelledby="contato-compras-aviso">
          <Shell className="!px-3 lg:!px-0">
            <div className="flex flex-col gap-4 rounded-[28px] bg-[var(--tint)] p-5 sm:flex-row sm:items-center sm:p-7">
              <span className="grid size-12 shrink-0 place-items-center rounded-[18px] bg-[var(--brand)] text-[var(--on-brand)]">
                <ShieldCheck className="size-6" aria-hidden />
              </span>
              <div className="min-w-0">
                <h2 id="contato-compras-aviso" className="disp m-0 text-[22px] leading-tight">
                  Dúvida sobre pedido, entrega ou pagamento?
                </h2>
                <p className="m-0 mt-1.5 max-w-[64ch] text-sm leading-relaxed text-[var(--ink-soft)]">
                  A compra é finalizada na loja indicada. Para trocas, entregas, reembolsos ou nota
                  fiscal, procure o atendimento oficial da loja onde o pedido foi concluído. Nunca
                  informe dados de cartão ou senhas por aqui.
                </p>
              </div>
              <Link
                to="/privacidade"
                className="tl-btn tl-btn--ghost tl-btn--sm shrink-0 !min-h-11 sm:ml-auto"
              >
                Privacidade
              </Link>
            </div>
          </Shell>
        </section>
      </div>
    </SolPageShell>
  );
}
