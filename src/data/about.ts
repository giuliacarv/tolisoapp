export interface AboutListItem {
  id: string;
  text: string;
}

export interface AboutCta {
  label: string;
  to: "/ofertas" | "/como-funciona";
}

/**
 * Copy oficial do manifesto de /sobre-nos (docs/copywriting/pages/28_sobre_nos/COPY.md),
 * alinhada à decisão DEC-019 (pescapromo.com) e às duas variantes de estado
 * operacional vigentes, sem alegações comerciais ou comunitárias não comprovadas.
 */
export const ABOUT_COPY = {
  eyebrow: "O clube pescapromo.com",
  h1: "Nascemos porque pagar caro já deu.",
  tagline: "O clube de quem não gosta de pagar preço cheio.",
  manifestoTitle: "A vida já é cara demais.",
  openingParagraph:
    "O salário chega. As contas chegam junto. E, quando finalmente sobra alguma coisa para comprar o que você quer, vem aquela sensação de que poderia estar pagando menos.",
  frustrations: [
    { id: "loja", text: "Mais uma loja para pesquisar." },
    { id: "cupom", text: "Mais um cupom que não funciona." },
    { id: "promocao", text: "Mais uma promoção que talvez nem seja promoção." },
  ] as readonly AboutListItem[],
  originLead: "Foi daí que nasceu o pescapromo.com.",
  originBody:
    "Porque você já trabalha demais para ganhar seu dinheiro. Não deveria precisar perder horas tentando descobrir como economizá-lo.",
  proposalPillars: [
    {
      id: "comunidade",
      text: "Estamos construindo uma comunidade de pessoas de verdade, procurando oportunidades para outras pessoas de verdade.",
    },
    {
      id: "garimpo",
      text: "Nossa proposta é garimpar ofertas, encontrar cupons, analisar condições e compartilhar achados para que você tenha mais informação na hora de comprar.",
    },
  ] as readonly AboutListItem[],
  philosophyHeadline: "Não queremos que você compre tudo.",
  philosophyLead: "Queremos que, quando decidir comprar alguma coisa, faça um bom negócio.",
  philosophyParagraphs: [
    "Porque economizar não é deixar de viver. É fazer o seu dinheiro valer mais dentro da vida que você quer viver.",
    "E, convenhamos: poucas coisas são tão satisfatórias quanto encontrar aquele produto que você queria por um preço que não esperava.",
  ] as readonly string[],
  signature: "Todo mundo fica liso. Só não precisa pagar caro.",
  brandLine: "pescapromo.com — O clube de quem não gosta de pagar preço cheio.",
  primaryCta: {
    label: "Encontrar meu próximo achado",
    to: "/ofertas",
  } satisfies AboutCta,
  secondaryCta: {
    label: "Conhecer o Clube",
    to: "/como-funciona",
  } satisfies AboutCta,
  seoDescription:
    "Conheça o manifesto e o propósito da PescaOferta: desconto de verdade, sem história de pescador, ajudando você a comprar melhor sem pagar preço cheio.",
} as const;
