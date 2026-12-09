import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Tag, X } from "lucide-react";

import { brand } from "@/components/brand/assets";

import { SolPageShell } from "@/components/home3/shell";

import { SITE_URL } from "@/config/site";

/** Etapas disponíveis hoje, da busca à consulta na loja. */
const STEPS = [
  {
    title: "A gente garimpa.",
    description: "Procuramos ofertas e cupons em diferentes lojas.",
    who: "pescapromo.com",
  },
  {
    title: "Você escolhe.",
    description: "Confira os preços, descontos e condições das oportunidades.",
    who: "Você",
  },
  {
    title: "Seu bolso agradece.",
    description: "Aproveite o que vale a pena diretamente na loja responsável.",
    who: "A loja",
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
    const title = "Como funciona | pescapromo.com";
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

const WRAP = "mx-auto w-full max-w-[1280px] px-4 lg:px-20";
const H2 = "disp m-0 text-[32px] leading-[0.95] lg:text-[48px]";
const EYEBROW = "m-0 mb-3 text-sm font-semibold text-[var(--brand)]";
const LEAD = "m-0 mt-4 max-w-[60ch] text-[15px] text-[var(--ink-soft)] lg:text-[17px]";

function HowItWorksPage() {
  return (
    <SolPageShell>
      <div className="tl flex flex-col gap-14 pb-4 pt-6 lg:gap-24 lg:pt-14">
        <HowHero />
        <StepsSection />
        <ScopeSection />
        <CtaSection />
      </div>
    </SolPageShell>
  );
}

function HowHero() {
  return (
    <header className={`${WRAP} flex items-center justify-between gap-8`}>
      <div>
        <p className={EYEBROW}>Como funciona</p>
        <h1 className="disp m-0 max-w-[9ch] text-[52px] leading-[0.9] lg:text-[104px]">
          A gente garimpa. Você decide.
        </h1>
        <p className="m-0 mt-5 max-w-[46ch] text-base lg:text-[21px]">
          Você já trabalhou para ganhar seu dinheiro. Deixa o garimpo com a gente. Reunimos
          oportunidades para facilitar sua pesquisa e ajudar você a decidir se vale a pena comprar.
        </p>
      </div>
      <img src={brand.bateia} alt="" className="hidden w-[280px] md:block" />
    </header>
  );
}

function StepsSection() {
  return (
    <section className={WRAP} aria-labelledby="etapas">
      <p className={EYEBROW}>Jornada</p>
      <h2 id="etapas" className={H2}>
        Etapas simples, sem letras miúdas
      </h2>
      <p className={LEAD}>
        Cada etapa mostra exatamente o que acontece de um lado e do outro: o que o pescapromo.com
        organiza e o que fica sob responsabilidade da loja.
      </p>
      <ol className="m-0 mt-8 grid list-none gap-4 p-0 md:grid-cols-3 lg:gap-6">
        {STEPS.map((step, index) => (
          <li
            key={step.title}
            className="flex flex-col gap-4 rounded-[28px] bg-[var(--surface)] p-7"
          >
            <span
              aria-hidden
              className="disp grid size-[72px] place-items-center rounded-full border-[5px] border-[var(--pop-deep)] bg-[var(--pop)] text-4xl"
            >
              {index + 1}
            </span>
            <h3 className="disp m-0 text-[26px] leading-none">{step.title}</h3>
            <p className="m-0 flex-1 text-[15px] text-[var(--ink-soft)]">{step.description}</p>
            <p className="m-0 border-t border-[var(--line)] pt-4 text-[13px] font-bold">
              Quem faz: <span className="text-[var(--brand)]">{step.who}</span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ScopeList({
  title,
  items,
  negative,
}: {
  title: string;
  items: string[];
  negative?: boolean;
}) {
  const Icon = negative ? X : Check;
  return (
    <div
      className={
        negative
          ? "rounded-[28px] bg-[var(--ink)] p-7 text-[var(--surface)]"
          : "rounded-[28px] bg-[var(--surface)] p-7"
      }
    >
      <h3 className="disp m-0 text-2xl">{title}</h3>
      <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-3 text-[15px]">
            <Icon
              className={`mt-0.5 size-5 shrink-0 ${negative ? "text-[var(--pop)]" : "text-[var(--brand)]"}`}
              aria-hidden
            />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ScopeSection() {
  return (
    <section className={WRAP} aria-labelledby="escopo">
      <p className={EYEBROW}>Responsabilidades</p>
      <h2 id="escopo" className={`${H2} max-w-[18ch]`}>
        O que está e o que não está no nosso escopo
      </h2>
      <p className={LEAD}>
        A compra, o pagamento, a entrega e o atendimento do pedido acontecem na loja responsável.
        Confira as regras antes de comprar.
      </p>
      <div className="mt-8 grid gap-4 lg:grid-cols-2 lg:gap-6">
        <ScopeList title="O que o pescapromo.com faz" items={DOES} />
        <ScopeList title="O que o pescapromo.com não faz" items={DOES_NOT} negative />
      </div>

      <div className="mt-6 flex flex-col gap-4 rounded-[28px] bg-[var(--tint)] p-7 sm:flex-row sm:items-center">
        <Tag className="size-7 shrink-0" aria-hidden />
        <div>
          <h3 className="m-0 text-lg font-bold">Como o pescapromo.com se mantém</h3>
          <p className="m-0 mt-1 text-sm">
            Nesta etapa, os atalhos de pesquisa abrem páginas públicas das lojas e não são links de
            afiliado. Qualquer relação comercial futura será identificada antes do clique.
          </p>
        </div>
        <Link to="/afiliados" className="tl-btn tl-btn--ghost shrink-0 sm:ml-auto">
          Divulgação de afiliados
        </Link>
      </div>

      <p className="m-0 mt-6 text-xs text-[var(--ink-soft)]">
        Os resultados externos podem mudar. Confirme preço, disponibilidade, frete e regras no site
        da loja.
      </p>
    </section>
  );
}

function CtaSection() {
  return (
    <section className="px-3" aria-labelledby="proximos-passos">
      <div className="relative overflow-hidden rounded-[40px] bg-[var(--sky)] py-12 lg:py-20">
        <div className={WRAP}>
          <h2
            id="proximos-passos"
            className="disp m-0 max-w-[16ch] text-[40px] leading-[0.92] lg:text-[72px]"
          >
            Antes de fechar o carrinho, abre o pescapromo
            <wbr />
            .com.
          </h2>
          <Link to="/ofertas" className="tl-btn tl-btn--pop mt-7">
            Encontrar meu próximo achado
          </Link>
        </div>
        <img
          src={brand.lisoAchado}
          alt=""
          className="absolute -bottom-6 right-20 hidden size-72 lg:block"
        />
      </div>
    </section>
  );
}
