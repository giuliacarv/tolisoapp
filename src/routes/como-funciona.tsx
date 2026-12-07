import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ExternalLink, Handshake, X } from "lucide-react";

import { Shell, SolHeading, SolPageHero, SolPageShell, SolSection } from "@/components/home3/shell";

import { SITE_URL } from "@/config/site";

/** Etapas disponíveis hoje, da busca à consulta na loja. */
const STEPS = [
  {
    title: "A gente garimpa.",
    description: "Procuramos ofertas e cupons em diferentes lojas.",
  },
  {
    title: "Você escolhe.",
    description: "Confira os preços, descontos e condições das oportunidades.",
  },
  {
    title: "Seu bolso agradece.",
    description: "Aproveite o que vale a pena diretamente na loja responsável.",
  },
];

const DOES = [
  "Ajuda você a pesquisar produtos e lojas",
  "Organiza informações disponíveis no catálogo",
  "Abre buscas públicas nas lojas",
  "Orienta você a conferir as condições na loja",
  "Exibe verificações quando há ofertas publicadas",
];

const DOES_NOT = [
  "Não vende os produtos",
  "Não processa o pagamento dos produtos",
  "Não realiza entregas",
  "Não fornece garantia dos produtos",
  "Não controla alterações realizadas pelas lojas",
];

export const Route = createFileRoute("/como-funciona")({
  head: () => {
    const title = "Como funciona | Tô Liso";
    const description =
      "Veja como pesquisar produtos, consultar lojas externas e confirmar as condições antes da compra.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `${SITE_URL}/como-funciona` },
        { property: "og:image", content: `${SITE_URL}/og-descontai.jpg` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: `${SITE_URL}/og-descontai.jpg` },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/como-funciona` }],
    };
  },
  component: HowItWorksPage,
});

function HowItWorksPage() {
  return (
    <SolPageShell>
      <HowHero />
      <StepsSection />
      <AffiliateSection />
      <ScopeSection />
      <CtaSection />
    </SolPageShell>
  );
}

function HowHero() {
  return (
    <SolPageHero
      eyebrow="Como funciona"
      title="A gente garimpa. Você decide."
      description="Você já trabalhou para ganhar seu dinheiro. Deixa o garimpo com a gente. Reunimos oportunidades para facilitar sua pesquisa e ajudar você a decidir se vale a pena comprar."
    />
  );
}

function StepsSection() {
  return (
    <SolSection className="pt-4" aria-labelledby="etapas">
      <Shell>
        <SolHeading
          eyebrow="Jornada"
          title={<span id="etapas">Etapas simples, sem letras miúdas</span>}
          description="Cada etapa mostra exatamente o que acontece de um lado e do outro: o que o Tô Liso organiza e o que fica sob responsabilidade da loja."
        />

        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="sol-card sol-card-hover relative flex flex-col gap-4 p-6 sm:p-7"
            >
              <span
                aria-hidden
                className="absolute right-6 top-5 grid size-10 place-items-center rounded-xl bg-secondary text-sm font-bold text-[var(--sol-strong)]"
              >
                {index + 1}
              </span>

              <h3 className="mt-10 text-lg font-bold tracking-[-0.02em] text-foreground">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </Shell>
    </SolSection>
  );
}

function AffiliateSection() {
  return (
    <SolSection className="bg-secondary/60" aria-labelledby="afiliados">
      <Shell>
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-14">
          <SolHeading
            eyebrow="Transparência"
            title={<span id="afiliados">Como o Tô Liso se mantém</span>}
          />

          <div className="sol-card p-6 sm:p-8">
            <span
              aria-hidden
              className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"
            >
              <Handshake className="size-5" strokeWidth={2.2} />
            </span>
            <p className="mt-4 text-sm leading-relaxed text-pretty text-muted-foreground">
              Nesta etapa, os atalhos de pesquisa abrem páginas públicas das lojas e não são links
              de afiliado. Qualquer relação comercial futura será identificada antes do clique.
            </p>
          </div>
        </div>
      </Shell>
    </SolSection>
  );
}

function ScopeSection() {
  return (
    <SolSection aria-labelledby="escopo">
      <Shell>
        <SolHeading
          eyebrow="Responsabilidades"
          title={<span id="escopo">O que está e o que não está no nosso escopo</span>}
          description="A compra, o pagamento, a entrega e o atendimento do pedido acontecem na loja responsável. Confira as regras antes de comprar."
        />

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <div className="sol-card p-6 sm:p-8">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              O que o Tô Liso faz
            </h3>
            <ul className="mt-5 space-y-3">
              {DOES.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-foreground">
                  <span
                    aria-hidden
                    className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-saving/15 text-saving"
                  >
                    <Check className="size-3.5" strokeWidth={2.5} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="sol-card border border-dashed border-border p-6 sm:p-8">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
              O que o Tô Liso não faz
            </h3>
            <ul className="mt-5 space-y-3">
              {DOES_NOT.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-muted-foreground">
                  <span
                    aria-hidden
                    className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"
                  >
                    <X className="size-3.5" strokeWidth={2.5} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-6 flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
          <ExternalLink
            className="mt-0.5 size-4 shrink-0 text-primary"
            strokeWidth={2}
            aria-hidden
          />
          <span>
            Os resultados externos podem mudar. Confirme preço, disponibilidade, frete e regras no
            site da loja.
          </span>
        </p>
      </Shell>
    </SolSection>
  );
}

function CtaSection() {
  return (
    <SolSection className="pt-0" aria-labelledby="proximos-passos">
      <Shell>
        <div className="sol-band rounded-[1.75rem] p-[clamp(1.75rem,4.5vw,3.5rem)]">
          <h2
            id="proximos-passos"
            className="max-w-2xl text-balance text-[clamp(1.9rem,5vw,3.2rem)] text-white"
          >
            Antes de fechar o carrinho, abre o Tô Liso.
          </h2>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/ofertas" className="sol-pill-ink text-sm">
              Encontrar meu próximo achado
            </Link>
          </div>
        </div>
      </Shell>
    </SolSection>
  );
}
