/**
 * Conteúdo estático da Central de Ajuda.
 * Mantido em arquivo separado para que a futura migração para banco de dados
 * ou CMS troque apenas a origem dos dados, sem tocar na interface.
 */
import { describeCouponCreditRule, describeProductCreditRule } from "@/config/business-rules";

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
    question: "Como criar uma conta no EconomizAI?",
    answer:
      "Abra Criar conta, informe seus dados e aceite os termos. O cadastro é encaminhado ao Supabase e exige confirmação por e-mail. O recebimento da mensagem ainda não foi confirmado; por isso, o fluxo não está liberado para uso público. Se a página informar conexão indisponível, esse ambiente não permite cadastrar.",
  },
  {
    id: "conta-dados",
    category: "Conta",
    question: "Preciso de conta para navegar pelas ofertas?",
    answer:
      "Não. Você pode usar a busca e abrir pesquisas públicas nas lojas sem criar conta. O EconomizAI ainda não compara preços automaticamente nem oferece resgates com créditos.",
  },
  {
    id: "creditos-como-funcionam",
    category: "Créditos",
    question: "Como funcionam os créditos?",
    answer: `O saldo e as regras de crédito são demonstrativos; não há compra, débito nem resgate ativo. A simulação usa estas regras ilustrativas: ${describeProductCreditRule("low").sentence} ${describeProductCreditRule("high").sentence} ${describeCouponCreditRule().sentence}`,
  },
  {
    id: "creditos-comprar",
    category: "Créditos",
    question: "Como serão comprados novos créditos?",
    answer:
      "Os pacotes de créditos ainda não estão disponíveis. Quando o pagamento seguro estiver conectado, a compra será feita dentro da própria plataforma, com valores e condições informados antes da confirmação.",
  },
  {
    id: "creditos-expiram",
    category: "Créditos",
    question: "O saldo exibido hoje é real?",
    answer:
      "Não. O saldo de 5 créditos mostrado nesta versão é demonstrativo e serve apenas para ilustrar a experiência. Nenhum crédito é debitado nesta etapa.",
  },
  {
    id: "ofertas-expirar",
    category: "Ofertas",
    question: "O que acontece se uma oferta expirar?",
    answer:
      "Itens marcados como expirados ficam visualmente desativados. Os produtos e preços da demonstração são ilustrativos; confirme preço, disponibilidade e condições diretamente na loja.",
  },
  {
    id: "ofertas-preco",
    category: "Ofertas",
    question: "O preço exibido é sempre o preço final?",
    answer:
      "Não. Os preços da demonstração são ilustrativos e não são cotações atuais. Confira valor final, frete e condições de pagamento diretamente na loja.",
  },
  {
    id: "cupons-validado",
    category: "Cupons",
    question: "Como saber se um cupom foi validado?",
    answer:
      "Em cupons publicados, o status e a data da última verificação são informados quando disponíveis. Na demonstração, nomes, status, datas e códigos são ilustrativos. Confirme as condições na loja antes de comprar.",
  },
  {
    id: "cupons-nao-funciona",
    category: "Cupons",
    question: "E se o cupom não funcionar na loja?",
    answer:
      "Os códigos da demonstração são fictícios. No catálogo público, o código não é liberado pelo EconomizAI; confirme na loja se há um benefício ativo e quais regras se aplicam.",
  },
  {
    id: "compras-onde",
    category: "Compras nas lojas",
    question: "Onde finalizo a compra?",
    answer:
      "A compra é finalizada no site ou aplicativo da loja. Use o link ou a pesquisa externa e confira as condições antes de pagar; o EconomizAI não tem um fluxo de resgate ativo.",
  },
  {
    id: "compras-vende",
    category: "Compras nas lojas",
    question: "O EconomizAI vende os produtos?",
    answer:
      "Não. Produtos e cupons exibidos na demonstração são exemplos, não ofertas disponíveis. Quando houver itens publicados no catálogo, a venda, o pagamento, a entrega e o suporte serão responsabilidade da loja indicada.",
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
      "As buscas públicas nas lojas disponíveis nesta etapa não são links de afiliado. Se links com relação comercial forem ativados no futuro, serão identificados antes do clique.",
  },
  {
    id: "privacidade-dados",
    category: "Privacidade e segurança",
    question: "O EconomizAI pede dados de pagamento?",
    answer:
      "Nunca. Não informe dados de cartão ou senhas no EconomizAI. Se decidir comprar, informe esses dados somente no ambiente da loja em que a compra será concluída.",
  },
] as const;
