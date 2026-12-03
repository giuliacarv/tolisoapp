import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  Coins,
  ShieldCheck,
  Sparkles,
  Ticket,
  Wallet,
} from "lucide-react";

import { ConfirmDialog } from "@/components/home/confirm-dialog";
import { Shell, SolHeading, SolPageHero, SolPageShell, SolSection } from "@/components/home3/shell";
import { describeCouponCreditRule, describeProductCreditRule } from "@/config/business-rules";
import { COUPON_REDEMPTION_COST } from "@/domain/coupons/coupon-rules";
import { DEMO_CREDIT_BALANCE } from "@/domain/credits/credit-rules";
import { formatCreditsLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

import { SITE_URL } from "@/config/site";

/** Opções do simulador — puramente educativas, nada é persistido. */
const SIMULATION_OPTIONS = [
  {
    id: "produto-ate-50",
    label: "Produto de até R$ 50,00",
    description: "Ofertas com preço final igual ou inferior a R$ 50,00.",
    cost: 1,
    icon: Coins,
  },
  {
    id: "produto-acima-50",
    label: "Produto acima de R$ 50,00",
    description: "Ofertas com preço final acima de R$ 50,00.",
    cost: 2,
    icon: Coins,
  },
  {
    id: "cupom",
    label: "Cupom",
    description: "Qualquer cupom da plataforma, independentemente da loja.",
    cost: COUPON_REDEMPTION_COST,
    icon: Ticket,
  },
] as const;

type SimulationId = (typeof SIMULATION_OPTIONS)[number]["id"];

const RULES = [
  {
    icon: Coins,
    title: `Produto ${describeProductCreditRule("low").range}`,
    value: describeProductCreditRule("low").cost,
  },
  {
    icon: Coins,
    title: `Produto ${describeProductCreditRule("high").range}`,
    value: describeProductCreditRule("high").cost,
  },
  { icon: Ticket, title: "Cupom", value: describeCouponCreditRule().cost },
];

const FAQ = [
  {
    question: "O que são créditos?",
    answer:
      "Créditos e regras são demonstrativos nesta versão. Não há saldo real, compra de créditos ou resgate de ofertas e cupons.",
  },
  {
    question: "Os créditos expiram?",
    answer:
      "A política de validade dos créditos ainda está em definição. As regras completas serão publicadas nesta página antes do lançamento, antes de qualquer compra ser disponibilizada.",
  },
  {
    question: "Posso receber estorno?",
    answer:
      "As condições de reembolso e cancelamento ainda não estão definidas comercialmente. A política será publicada antes do lançamento e antes de qualquer cobrança existir na plataforma.",
  },
  {
    question: "A compra do produto está incluída?",
    answer:
      "Não há créditos ativos no EconomizAI. Quando você compra um produto encontrado por uma busca externa, pagamento, entrega, garantia e atendimento são responsabilidade da loja.",
  },
  {
    question: "Onde acompanho meu saldo?",
    answer:
      "A conta atual salva perfil, favoritos e produtos vistos. Não há saldo real nem extrato de créditos; o indicador e as regras desta página são apenas demonstrativos.",
  },
];

export const Route = createFileRoute("/creditos")({
  head: () => {
    const title = "Créditos | Tô Liso";
    const description =
      "Créditos, compras e resgates não estão ativos no EconomizAI. O envio de e-mails de conta ainda precisa ser validado antes da liberação ao público.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `${SITE_URL}/creditos` },
        { property: "og:image", content: `${SITE_URL}/og-descontai.jpg` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: `${SITE_URL}/og-descontai.jpg` },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/creditos` }],
    };
  },
  component: CreditsPage,
});

function CreditsPage() {
  const [purchaseOpen, setPurchaseOpen] = useState(false);

  return (
    <SolPageShell>
      <CreditsHero />
      <CreditsRules />
      <CreditsSimulator />
      <BuyCredits onOpen={() => setPurchaseOpen(true)} />
      <CreditsFaq />

      {/* Nenhum pagamento é processado: apenas comunica a etapa futura. */}
      <ConfirmDialog
        open={purchaseOpen}
        onOpenChange={setPurchaseOpen}
        title="Compra de créditos não disponível"
        description="Não há compra nem cobrança de créditos nesta versão do EconomizAI."
        confirmLabel="Entendi"
        cancelLabel="Fechar"
        onConfirm={() => setPurchaseOpen(false)}
      />
    </SolPageShell>
  );
}

function CreditsHero() {
  return (
    <SolPageHero
      variant="band"
      eyebrow="PRÉVIA DO CLUBE"
      title="Conheça a prévia dos créditos."
      description="Estamos preparando uma forma de recompensar a participação no Clube. Por enquanto, esta página é uma demonstração: não há saldo real, compra ou resgate de créditos."
    >
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/ofertas" className="sol-pill-ink text-sm">
          Explorar ofertas
          <ArrowRight className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
        </Link>

        <span className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs font-bold text-white">
          <Wallet className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
          Saldo demonstrativo: {formatCreditsLabel(DEMO_CREDIT_BALANCE)}
        </span>
      </div>
    </SolPageHero>
  );
}

function CreditsRules() {
  return (
    <SolSection aria-labelledby="regras-de-credito">
      <Shell>
        <SolHeading
          eyebrow="Regras"
          title={<span id="regras-de-credito">Regras apenas ilustrativas</span>}
          description="Os valores abaixo servem somente para a simulação e não representam um serviço disponível hoje."
        />

        <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {RULES.map((rule) => {
            const Icon = rule.icon;
            return (
              <li
                key={rule.title}
                className="sol-card sol-card-hover flex h-full flex-col gap-3 p-6"
              >
                <span
                  aria-hidden
                  className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"
                >
                  <Icon className="size-5" strokeWidth={2.2} />
                </span>
                <p className="text-sm font-medium leading-relaxed text-muted-foreground">
                  {rule.title}
                </p>
                <p className="mt-auto text-2xl font-extrabold tracking-[-0.03em] text-foreground">
                  {rule.value}
                </p>
              </li>
            );
          })}
        </ul>
      </Shell>
    </SolSection>
  );
}

function CreditsSimulator() {
  const [selected, setSelected] = useState<SimulationId>("produto-ate-50");

  const option = useMemo(
    () => SIMULATION_OPTIONS.find((item) => item.id === selected) ?? SIMULATION_OPTIONS[0],
    [selected],
  );

  return (
    <SolSection className="bg-secondary/60" aria-labelledby="simulador">
      <Shell>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-1.5 text-xs font-bold text-foreground shadow-soft">
            <Sparkles className="size-3.5 shrink-0 text-primary" strokeWidth={2.2} aria-hidden />
            Simulação educativa
          </span>
        </div>

        <SolHeading
          className="mt-4"
          eyebrow="Simulador"
          title={<span id="simulador">Veja como os créditos poderiam funcionar.</span>}
          description="Ferramenta apenas educativa: nenhum saldo é alterado, nenhum resgate é registrado e nenhum dado é salvo."
        />

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
          {/* Seleção do tipo de resgate */}
          <fieldset className="min-w-0">
            <legend className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Escolha o que quer simular
            </legend>

            <div className="mt-4 grid gap-3">
              {SIMULATION_OPTIONS.map((item) => {
                const Icon = item.icon;
                const isActive = item.id === selected;

                return (
                  <label
                    key={item.id}
                    className={cn(
                      "sol-card flex cursor-pointer items-start gap-3.5 border-2 p-5 transition-all duration-200",
                      isActive
                        ? "border-primary shadow-lift"
                        : "border-transparent hover:border-primary/40",
                      "focus-within:ring-2 focus-within:ring-primary/40",
                    )}
                  >
                    <input
                      type="radio"
                      name="simulacao-credito"
                      value={item.id}
                      checked={isActive}
                      onChange={() => setSelected(item.id)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden
                      className={cn(
                        "mt-0.5 grid size-10 shrink-0 place-items-center rounded-2xl transition-colors",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "bg-primary/10 text-primary",
                      )}
                    >
                      <Icon className="size-5" strokeWidth={2.2} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-foreground">{item.label}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </span>
                    </span>
                    <span className="ml-auto shrink-0 self-center rounded-full bg-secondary px-3 py-1 text-xs font-bold text-foreground">
                      {formatCreditsLabel(item.cost)}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Resultado da simulação */}
          <div className="sol-card p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Resultado da simulação
            </p>

            <p
              aria-live="polite"
              className="mt-4 text-[clamp(2.25rem,4.5vw,3.5rem)] font-extrabold leading-none tracking-[-0.04em] text-primary"
            >
              {formatCreditsLabel(option.cost)}
            </p>

            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Custo hipotético para simular: {option.label.toLowerCase()}.
            </p>

            <dl className="mt-6 space-y-2 rounded-2xl bg-secondary p-4 text-xs">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Saldo demonstrativo</dt>
                <dd className="font-bold text-foreground">
                  {formatCreditsLabel(DEMO_CREDIT_BALANCE)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Custo simulado</dt>
                <dd className="font-bold text-primary">−{formatCreditsLabel(option.cost)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-border pt-2">
                <dt className="font-bold text-foreground">Saldo hipotético</dt>
                <dd className="font-bold text-foreground">
                  {formatCreditsLabel(Math.max(DEMO_CREDIT_BALANCE - option.cost, 0))}
                </dd>
              </div>
            </dl>

            <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-primary"
                strokeWidth={2}
                aria-hidden
              />
              <span>
                Simulação educativa. Nenhum crédito é debitado e nenhuma informação é armazenada.
              </span>
            </p>
          </div>
        </div>
      </Shell>
    </SolSection>
  );
}

function BuyCredits({ onOpen }: { onOpen: () => void }) {
  return (
    <SolSection aria-labelledby="comprar-creditos">
      <Shell>
        <div className="sol-band rounded-[2.5rem] p-[clamp(1.75rem,4.5vw,3.5rem)] shadow-lift">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-white">
              Créditos adicionais
            </span>

            <h2
              id="comprar-creditos"
              className="mt-4 text-balance text-[clamp(1.9rem,5vw,3.2rem)] text-white"
            >
              Compra de créditos indisponível
            </h2>

            <p className="mt-4 max-w-[54ch] text-pretty text-sm leading-relaxed text-white/85">
              Os pacotes e o checkout seguro serão disponibilizados em uma próxima etapa.
            </p>

            <button type="button" onClick={onOpen} className="sol-pill-ink mt-7 text-sm">
              <Coins className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
              Ver status da compra
            </button>

            <p className="mt-5 inline-flex items-start gap-2 text-xs leading-relaxed text-white/80">
              <BadgeCheck className="mt-0.5 size-4 shrink-0" strokeWidth={2} aria-hidden />
              <span>
                Nenhum dado financeiro é solicitado nesta etapa. Valores e pacotes serão publicados
                quando o checkout estiver disponível.
              </span>
            </p>
          </div>
        </div>
      </Shell>
    </SolSection>
  );
}

function CreditsFaq() {
  return (
    <SolSection className="pt-0" aria-labelledby="perguntas-rapidas">
      <Shell>
        <SolHeading
          eyebrow="Perguntas rápidas"
          title={<span id="perguntas-rapidas">Dúvidas sobre créditos</span>}
          description="Respostas objetivas sobre o funcionamento atual. O que ainda não está definido está sinalizado com transparência."
        />

        <div className="sol-card mt-10 max-w-3xl px-6 py-2 sm:px-8">
          {FAQ.map((item) => (
            <details key={item.question} className="group border-b border-border last:border-b-0">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-5 text-left text-sm font-bold text-foreground marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
                {item.question}
                <ChevronDown
                  className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <p className="pb-5 text-sm leading-relaxed text-muted-foreground">{item.answer}</p>
            </details>
          ))}
        </div>

        <div className="mt-8">
          <Link to="/cupons" className="sol-pill-ghost text-sm">
            Ver cupons disponíveis
            <ArrowRight className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
          </Link>
        </div>
      </Shell>
    </SolSection>
  );
}
