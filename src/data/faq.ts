/**
 * Conteúdo estático da Central de Ajuda.
 * Mantido em arquivo separado para que a futura migração para banco de dados
 * ou CMS troque apenas a origem dos dados, sem tocar na interface.
 */
export type FaqCategory =
  | "Conta"
  | "Créditos"
  | "Ofertas"
  | "Cupons"
  | "Compras nas lojas"
  | "Privacidade e segurança";

export const FAQ_CATEGORIES: readonly FaqCategory[] = [
  "Conta",
  "Créditos",
  "Ofertas",
  "Cupons",
  "Compras nas lojas",
  "Privacidade e segurança",
] as const;

export interface FaqEntry {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
}

export const FAQ_ENTRIES: readonly FaqEntry[] = [
  {
    id: "conta-criar",
    category: "Conta",
    question: "Como criar uma conta no pescapromo.com?",
    answer:
      "Informe seus dados no formulário de cadastro e confirme seu e-mail. A disponibilidade do cadastro e os próximos passos aparecem no próprio fluxo.",
  },
  {
    id: "conta-dados",
    category: "Conta",
    question: "Preciso de conta para navegar pelas ofertas?",
    answer:
      "Não. Você pode pesquisar produtos e abrir páginas públicas das lojas sem criar conta. A conta reúne seu perfil, favoritos e histórico nos dispositivos em que você entrar.",
  },
  {
    id: "creditos-como-funcionam",
    category: "Créditos",
    question: "Os créditos estão disponíveis?",
    answer: "Não. Créditos e resgates ainda não estão disponíveis no pescapromo.com.",
  },
  {
    id: "creditos-comprar",
    category: "Créditos",
    question: "Posso comprar créditos?",
    answer: "Não há compra de créditos disponível no pescapromo.com.",
  },
  {
    id: "creditos-expiram",
    category: "Créditos",
    question: "Onde acompanho meu saldo?",
    answer: "Não há saldo de créditos ativo no pescapromo.com.",
  },
  {
    id: "ofertas-expirar",
    category: "Ofertas",
    question: "O que acontece se uma oferta expirar?",
    answer:
      "Ofertas expiradas ficam indisponíveis para compra. Confira preço, disponibilidade e condições diretamente na loja.",
  },
  {
    id: "ofertas-preco",
    category: "Ofertas",
    question: "O preço exibido é sempre o preço final?",
    answer:
      "Não. A loja define o preço, o estoque, o frete e as condições. Confira o total antes de comprar.",
  },
  {
    id: "cupons-validado",
    category: "Cupons",
    question: "Como saber se um cupom foi validado?",
    answer:
      "O status e a data da conferência aparecem quando registrados. Essa informação não garante preço ou disponibilidade futura; confira as condições na loja.",
  },
  {
    id: "cupons-nao-funciona",
    category: "Cupons",
    question: "E se o cupom não funcionar na loja?",
    answer:
      "Os códigos não são liberados pelo catálogo público. Quando houver um link, consulte a loja para conferir se há um benefício ativo e quais regras se aplicam.",
  },
  {
    id: "compras-onde",
    category: "Compras nas lojas",
    question: "Onde finalizo a compra?",
    answer:
      "A compra é finalizada no site ou aplicativo da loja. Confira as condições antes de pagar.",
  },
  {
    id: "compras-vende",
    category: "Compras nas lojas",
    question: "O pescapromo.com vende os produtos?",
    answer:
      "Não. O pescapromo.com ajuda você a encontrar oportunidades; a venda, o pagamento, a entrega e o atendimento são responsabilidade da loja indicada.",
  },
  {
    id: "compras-entrega",
    category: "Compras nas lojas",
    question: "Quem cuida da entrega e garantia?",
    answer:
      "A loja onde a compra foi concluída. Prazos de entrega, trocas, devoluções, garantia e atendimento pós-venda seguem as políticas dessa loja.",
  },
  {
    id: "privacidade-afiliado",
    category: "Privacidade e segurança",
    question: "Como funciona um link de afiliado?",
    answer:
      "Os links de pesquisa abrem páginas públicas das lojas e não são links de afiliado. Links comerciais serão identificados antes do clique, quando houver.",
  },
  {
    id: "privacidade-dados",
    category: "Privacidade e segurança",
    question: "O pescapromo.com pede dados de pagamento?",
    answer:
      "Nunca. Não informe dados de cartão ou senhas no pescapromo.com. Se decidir comprar, informe esses dados somente no ambiente da loja em que a compra será concluída.",
  },
] as const;
