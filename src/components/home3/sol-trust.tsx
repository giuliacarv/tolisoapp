import { BadgeCheck, Eye, Lock, Store } from "lucide-react";

import { Shell, SolHeading, SolSection } from "./shell";
import { hasLiveCatalog } from "@/services/live-catalog-source";

const PILLARS = [
  {
    icon: BadgeCheck,
    title: "Vitrine em demonstração",
    text: "Os preços e descontos exibidos nos exemplos não são acompanhados em tempo real.",
  },
  {
    icon: Store,
    title: "Pesquise direto nas lojas",
    text: "Os atalhos de pesquisa abrem as páginas públicas da Amazon e do Mercado Livre.",
  },
  {
    icon: Eye,
    title: "Links transparentes",
    text: "Os atalhos de pesquisa não são links de afiliados. Integrações comerciais ainda não foram ativadas.",
  },
  {
    icon: Lock,
    title: "Favoritos sob seu controle",
    text: "Visitantes salvam favoritos e histórico neste dispositivo. Com a conta conectada, novos itens sincronizam; o que foi salvo como visitante pode ser importado na Minha conta.",
  },
] as const;

/** Quatro pilares de transparência em cartões brancos. */
export function SolTrust() {
  const live = hasLiveCatalog();
  return (
    <SolSection className="bg-secondary/60">
      <Shell>
        <SolHeading
          eyebrow="NEM TODO DESCONTO MERECE O SEU DINHEIRO"
          title={live ? "Tem promoção que só é boa pra quem vende." : "Nem tudo que parece promoção está barato."}
          description={
            live
              ? "Preço riscado não é garantia de economia. Confira a data da verificação e as condições antes de comprar."
              : "Estamos preparando a curadoria do Tô Liso. Por enquanto, confira as condições diretamente nas lojas."
          }
        />

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(live
            ? [
                {
                  icon: BadgeCheck,
                  title: "Verificação com data e condições.",
                  text: "Apenas ofertas verificadas nos últimos 7 dias aparecem no catálogo público.",
                },
                {
                  icon: Store,
                  title: "Compra na loja",
                  text: "A compra, o pagamento e a entrega são responsabilidade do vendedor.",
                },
                {
                  icon: Eye,
                  title: "Loja e origem da oferta",
                  text: "Cada oferta cadastrada contém uma URL de origem e um destino.",
                },
                {
                  icon: Lock,
                  title: "Favoritos e histórico",
                  text: "Visitantes salvam localmente neste dispositivo. Com a conta conectada, perfil, favoritos e novos itens do histórico sincronizam; dados locais podem ser importados na Minha conta.",
                },
              ]
            : PILLARS
          ).map(({ icon: Icon, title, text }) => (
            <article key={title} className="sol-card sol-card-hover flex flex-col gap-3 p-6">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" strokeWidth={2.2} aria-hidden />
              </span>
              <h3 className="text-base font-extrabold tracking-[-0.02em] text-foreground">
                {title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </Shell>
    </SolSection>
  );
}
