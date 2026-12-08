import { ExternalLink, Tag } from "lucide-react";

import { Shell, SolSection } from "./shell";

const CHECKPOINTS = [
  {
    icon: Tag,
    title: "Confira antes de comprar",
    text: "Preço, disponibilidade, frete, validade e condições podem mudar. Confirme tudo com a loja.",
  },
  {
    icon: ExternalLink,
    title: "Compra na loja",
    text: "O pagamento, a entrega, a garantia e o atendimento do pedido ficam com o vendedor.",
  },
] as const;

export function SolTrust() {
  return (
    <SolSection
      aria-labelledby="sol-confianca-heading"
      className="border-y border-border/75 bg-secondary"
    >
      <Shell>
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
          <div className="py-2">
            <p className="border-l-2 border-primary pl-3 text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--sol-strong)]">
              Nem todo desconto merece o seu dinheiro
            </p>
            <h2
              id="sol-confianca-heading"
              className="mt-5 max-w-[16ch] font-display text-balance text-[clamp(2.4rem,5.4vw,4.6rem)] leading-[0.98] tracking-[-0.045em] text-foreground"
            >
              Tem promoção que só é boa pra quem vende.
            </h2>
            <p className="mt-6 max-w-[48ch] text-base leading-[1.75] text-muted-foreground">
              Preço riscado não é garantia de economia. Cupom anunciado nem sempre funciona. E uma
              etiqueta enorme de desconto não significa que você encontrou um bom negócio.
            </p>
          </div>

          <div className="relative isolate overflow-hidden rounded-[1.5rem] bg-ink p-6 text-white shadow-[0_26px_60px_-44px_rgba(23,27,41,0.7)] sm:p-9">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-24 -top-28 -z-10 size-[22rem] rounded-full border-[2rem] border-white/[0.045]"
            />
            <h3 className="max-w-[24ch] font-display text-2xl font-semibold tracking-[-0.035em] text-white sm:text-[1.8rem]">
              Seu dinheiro continua sob seu controle.
            </h3>
            <p className="mt-3 max-w-[46ch] text-sm leading-relaxed text-white/65">
              Você decide se vale a pena comprar, quando e onde.
            </p>
            <ul className="mt-7 divide-y divide-white/12 border-t border-white/12">
              {CHECKPOINTS.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-start gap-4 py-5 last:pb-0">
                  <span className="grid size-10 shrink-0 place-items-center rounded-[0.85rem] bg-primary/15 text-orange-100">
                    <Icon className="size-4.5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-white">{title}</h4>
                    <p className="mt-1 text-sm leading-relaxed text-white/65">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Shell>
    </SolSection>
  );
}
