import { Link } from "@tanstack/react-router";
import { ArrowUpRight, FileText, Layers } from "lucide-react";

import { Coin } from "@/components/brand/parts";
import {
  COUPON_CREDIT_COST,
  CREDIT_QUEST_REWARDS,
  PRODUCT_CREDIT_COST_HIGH,
  PRODUCT_CREDIT_COST_LOW,
  describeProductCreditRule,
  formatCreditCount,
} from "@/config/business-rules";
import { FAQ_CATEGORIES, type FaqCategory } from "@/data/faq";
import { cn } from "@/lib/utils";

import { FAQ_CATEGORY_ICON } from "./faq-category-styles";

export interface FaqSidebarProps {
  selectedCategory: FaqCategory | null;
  counts: Record<FaqCategory, number>;
  totalMatches: number;
  onSelectCategory: (category: FaqCategory | null) => void;
}

const HELPFUL_LINKS = [
  { label: "Como funciona", to: "/como-funciona" },
  { label: "Sobre nós", to: "/sobre-nos" },
  { label: "Blog", to: "/blog" },
  { label: "Divulgação de afiliados", to: "/afiliados" },
  { label: "Termos de uso", to: "/termos" },
  { label: "Política de privacidade", to: "/privacidade" },
  { label: "Política de cookies", to: "/cookies" },
] as const;

const lowRule = describeProductCreditRule("low");
const highRule = describeProductCreditRule("high");
const maxQuestCredits =
  CREDIT_QUEST_REWARDS.signup +
  CREDIT_QUEST_REWARDS.email +
  CREDIT_QUEST_REWARDS.whatsapp +
  CREDIT_QUEST_REWARDS.instagram;

/**
 * Barra lateral fixa no desktop: navegação de categorias, resumo vivo das regras
 * de créditos (derivado de `business-rules.ts`) e atalhos legais.
 */
export function FaqSidebar({
  selectedCategory,
  counts,
  totalMatches,
  onSelectCategory,
}: FaqSidebarProps) {
  return (
    <aside className="hidden min-w-0 lg:block" aria-label="Atalhos da Central de ajuda">
      <div className="sticky top-[calc(var(--sticky-header-offset,8rem)+1rem)] flex flex-col gap-4">
        {/* Navegação de temas */}
        <nav
          aria-label="Filtrar perguntas na barra lateral"
          className="rounded-[26px] bg-[var(--surface)] p-4 shadow-[inset_0_0_0_1.5px_var(--line)]"
        >
          <p className="m-0 px-2 pb-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
            Temas
          </p>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            <li>
              <button
                type="button"
                aria-pressed={selectedCategory === null}
                onClick={() => onSelectCategory(null)}
                className={cn(
                  "flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-[14px] border-0 px-3 text-left text-sm font-bold transition-colors",
                  selectedCategory === null
                    ? "bg-[var(--ink)] text-[var(--surface)]"
                    : "bg-transparent text-[var(--ink)] hover:bg-[var(--tint)]",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Layers className="size-4 shrink-0" aria-hidden />
                  <span className="truncate">Todas as perguntas</span>
                </span>
                <span
                  className={cn(
                    "inline-flex min-h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-extrabold",
                    selectedCategory === null
                      ? "bg-[var(--pop)] text-[var(--on-pop)]"
                      : "bg-[var(--tint)] text-[var(--ink)]",
                  )}
                >
                  {totalMatches}
                </span>
              </button>
            </li>
            {FAQ_CATEGORIES.map((category) => {
              const Icon = FAQ_CATEGORY_ICON[category];
              const isActive = selectedCategory === category;
              return (
                <li key={category}>
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectCategory(isActive ? null : category)}
                    className={cn(
                      "flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-[14px] border-0 px-3 text-left text-sm font-semibold transition-colors",
                      isActive
                        ? "bg-[var(--ink)] text-[var(--surface)]"
                        : "bg-transparent text-[var(--ink)] hover:bg-[var(--tint)]",
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon className="size-4 shrink-0" aria-hidden />
                      <span className="truncate">{category}</span>
                    </span>
                    <span
                      className={cn(
                        "inline-flex min-h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-extrabold",
                        isActive
                          ? "bg-[var(--pop)] text-[var(--on-pop)]"
                          : "bg-[var(--tint)] text-[var(--ink)]",
                      )}
                    >
                      {counts[category]}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Cartão de regras de créditos derivado de business-rules.ts */}
        <section
          aria-labelledby="faq-resumo-creditos"
          className="rounded-[26px] bg-[var(--tint)] p-5 text-[var(--ink)]"
        >
          <p className="m-0 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.12em] text-[var(--brand)]">
            <Coin className="text-base" /> Resumo de créditos
          </p>
          <h3 id="faq-resumo-creditos" className="disp m-0 mt-1.5 text-[22px] leading-tight">
            Regras de resgate
          </h3>

          <dl className="m-0 mt-4 flex flex-col gap-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 rounded-[14px] bg-[var(--surface)] px-3 py-2.5">
              <dt className="font-semibold text-[var(--ink-soft)]">Ofertas {lowRule.range}</dt>
              <dd className="m-0 flex shrink-0 items-center gap-1.5 font-extrabold text-[var(--ink)]">
                <Coin /> {formatCreditCount(PRODUCT_CREDIT_COST_LOW)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-[14px] bg-[var(--surface)] px-3 py-2.5">
              <dt className="font-semibold text-[var(--ink-soft)]">Ofertas {highRule.range}</dt>
              <dd className="m-0 flex shrink-0 items-center gap-1.5 font-extrabold text-[var(--ink)]">
                <Coin /> {formatCreditCount(PRODUCT_CREDIT_COST_HIGH)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-[14px] bg-[var(--surface)] px-3 py-2.5">
              <dt className="font-semibold text-[var(--ink-soft)]">Cupons elegíveis</dt>
              <dd className="m-0 flex shrink-0 items-center gap-1.5 font-extrabold text-[var(--ink)]">
                <Coin /> {formatCreditCount(COUPON_CREDIT_COST)}
              </dd>
            </div>
          </dl>

          <p className="m-0 mt-3.5 text-xs leading-relaxed text-[var(--ink-soft)]">
            Até <strong>{formatCreditCount(maxQuestCredits)}</strong> grátis em conquistas. Saldo
            salvo no navegador, sem valor financeiro; compra de créditos em breve.
          </p>
        </section>

        {/* Documentos e transparência */}
        <nav
          aria-label="Documentos de transparência"
          className="rounded-[26px] bg-[var(--surface)] p-4 shadow-[inset_0_0_0_1.5px_var(--line)]"
        >
          <p className="m-0 flex items-center gap-2 px-2 pb-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--ink-soft)]">
            <FileText className="size-3.5" aria-hidden /> Transparência
          </p>
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
            {HELPFUL_LINKS.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="flex min-h-11 items-center justify-between gap-2 rounded-[12px] px-2.5 text-sm font-semibold text-[var(--ink)] no-underline transition-colors hover:bg-[var(--tint)]"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight className="size-4 shrink-0 text-[var(--ink-soft)]" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </aside>
  );
}
