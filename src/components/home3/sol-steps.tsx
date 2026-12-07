import { ArrowRight, Search, SlidersHorizontal, Wallet } from "lucide-react";

import { HOW_IT_WORKS_STEPS } from "@/data/how-it-works";

import { Shell, SolSection } from "./shell";

const presentation = [
  { title: "Busque um produto", icon: Search, tone: "bg-primary/15 text-orange-100" },
  { title: "Confira na loja", icon: SlidersHorizontal, tone: "bg-white/10 text-white" },
  { title: "Seu bolso agradece", icon: Wallet, tone: "bg-primary/15 text-orange-100" },
] as const;

export function SolSteps() {
  return (
    <SolSection id="sol-como-funciona" aria-labelledby="sol-como-funciona-heading">
      <Shell>
        <div className="relative isolate overflow-hidden rounded-[1.7rem] border border-white/10 bg-ink p-[clamp(1.25rem,4vw,3.5rem)] text-white shadow-[0_26px_60px_-44px_rgba(23,27,41,0.7)]">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-28 -top-36 -z-10 size-[28rem] rounded-full border-[2.5rem] border-white/[0.045]"
          />
          <div className="flex flex-col items-start gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="border-l-2 border-primary pl-3 text-xs font-bold uppercase tracking-[0.2em] text-orange-100">
                Como funciona
              </p>
              <h2
                id="sol-como-funciona-heading"
                className="mt-4 max-w-[22ch] font-display text-[clamp(1.8rem,4.1vw,3.6rem)] leading-[1.04] tracking-[-0.04em] text-balance"
              >
                Você já trabalhou para ganhar seu dinheiro.{" "}
                <span className="text-orange-200">Deixa o garimpo com a gente.</span>
              </h2>
            </div>
            <a href="#sol-search" className="sol-pill w-full text-sm sm:w-auto lg:shrink-0">
              Encontrar meu próximo achado
              <ArrowRight className="size-4 shrink-0" aria-hidden />
            </a>
          </div>

          <ol className="mt-10 grid gap-3 md:grid-cols-3 md:gap-4">
            {presentation.map(({ title, icon: Icon, tone }, index) => {
              const step = HOW_IT_WORKS_STEPS[index];
              return (
                <li
                  key={step.id}
                  className="group relative flex h-full min-h-[11rem] flex-col overflow-hidden rounded-[1.2rem] border border-white/10 bg-white/[0.045] p-5 transition-colors duration-300 hover:bg-white/[0.075] sm:min-h-[12rem] sm:p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className={`grid size-11 place-items-center rounded-[0.85rem] ${tone}`}>
                      <Icon className="size-5" strokeWidth={1.8} aria-hidden />
                    </span>
                    <span className="font-display text-sm font-medium tabular-nums tracking-[0.08em] text-white/40">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="mt-6">
                    <h3 className="font-display text-xl font-semibold tracking-[-0.025em] text-white">
                      {title}
                    </h3>
                    <p className="mt-2 max-w-[38ch] text-sm leading-relaxed text-white/68">
                      {index === 2
                        ? "Aproveite o que vale a pena diretamente na loja responsável."
                        : step.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </Shell>
    </SolSection>
  );
}
