import {
  CREDIT_QUEST_REWARDS,
  describeCouponCreditRule,
  describeProductCreditRule,
  formatCreditCount,
} from "@/config/business-rules";

/**
 * Conteúdo estático da Central de Ajuda / FAQ.
 * Mantido em arquivo separado para que a futura migração para banco de dados
 * ou CMS troque apenas a origem dos dados, sem tocar na interface.
 */
export type FaqCategory =
  | "Ofertas"
  | "Cupons"
  | "Créditos"
  | "Conta"
  | "Compras nas lojas"
  | "Privacidade e segurança";

export const FAQ_CATEGORIES: readonly FaqCategory[] = [
  "Ofertas",
  "Cupons",
  "Créditos",
  "Conta",
  "Compras nas lojas",
  "Privacidade e segurança",
] as const;

export type FaqCategoryAccent = "pop" | "candy" | "sky" | "tint" | "brand" | "grape";

export interface FaqCategoryMeta {
  readonly id: FaqCategory;
  readonly shortLabel: string;
  readonly summary: string;
  readonly accent: FaqCategoryAccent;
}

export const FAQ_CATEGORY_META: Record<FaqCategory, FaqCategoryMeta> = {
  Ofertas: {
    id: "Ofertas",
    shortLabel: "Ofertas",
    summary: "Preços, validade e garimpo",
    accent: "pop",
  },
  Cupons: {
    id: "Cupons",
    shortLabel: "Cupons",
    summary: "Regras, códigos e conferência",
    accent: "candy",
  },
  Créditos: {
    id: "Créditos",
    shortLabel: "Créditos",
    summary: "Conquistas, saldo e resgates",
    accent: "sky",
  },
  Conta: {
    id: "Conta",
    shortLabel: "Conta",
    summary: "Cadastro, acesso e favoritos",
    accent: "tint",
  },
  "Compras nas lojas": {
    id: "Compras nas lojas",
    shortLabel: "Compras",
    summary: "Pagamento, entrega e garantia",
    accent: "pop",
  },
  "Privacidade e segurança": {
    id: "Privacidade e segurança",
    shortLabel: "Segurança",
    summary: "Dados, afiliados e LGPD",
    accent: "sky",
  },
};

export type FaqActionRoute =
  | "/ofertas"
  | "/cupons"
  | "/como-funciona"
  | "/criar-conta"
  | "/entrar"
  | "/recuperar-senha"
  | "/minha-conta"
  | "/favoritos"
  | "/afiliados"
  | "/privacidade"
  | "/cookies"
  | "/termos";

export interface FaqActionLink {
  readonly label: string;
  readonly to: FaqActionRoute;
}

export interface FaqEntry {
  readonly id: string;
  readonly category: FaqCategory;
  readonly question: string;
  readonly answer: string;
  readonly highlights?: readonly string[];
  readonly keywords?: readonly string[];
  readonly action?: FaqActionLink;
  /** Resumo curto exibido no destaque inicial de objeções frequentes. */
  readonly quickSummary?: string;
  readonly featured?: boolean;
}

const lowTierRule = describeProductCreditRule("low");
const highTierRule = describeProductCreditRule("high");
const couponRule = describeCouponCreditRule();

/** Sugestões de busca rápida inspiradas nos atalhos do cabeçalho Feira. */
export const FAQ_QUICK_SEARCHES = [
  { label: "Créditos", dotClass: "bg-[var(--pop)]" },
  { label: "Cupom", dotClass: "bg-[var(--candy)]" },
  { label: "Preço", dotClass: "bg-[var(--sky)]" },
  { label: "Entrega", dotClass: "bg-[var(--grape)]" },
  { label: "Excluir conta", dotClass: "bg-[var(--sky)]" },
] as const;

/** Resumo de fronteiras de responsabilidade alinhado a `/como-funciona` e `/termos`. */
export const FAQ_SCOPE_COMPARE = {
  here: [
    "Reúne ofertas, cupons e atalhos de pesquisa em diferentes lojas",
    "Mostra regras, validade e data de conferência quando registradas",
    "Guarda favoritos, carrinho de comparação e ferramentas locais",
    "Identifica links comerciais antes do clique, quando ativados",
  ],
  store: [
    "Define preço final, estoque, frete, parcelamento e regras do cupom",
    "Processa o pagamento e emite a nota fiscal do pedido",
    "Realiza a entrega, trocas, devoluções e reembolsos",
    "Atende dúvidas de pós-venda e garantia do produto",
  ],
} as const;

export const FAQ_ENTRIES: readonly FaqEntry[] = [
  {
    id: "ofertas-preco",
    category: "Ofertas",
    question: "O preço exibido é sempre o preço final?",
    answer:
      "Não. A loja define o preço, o estoque, o frete e as condições. Confira o total antes de comprar.",
    highlights: [
      "Valores promocionais podem mudar ou acabar a qualquer momento sem aviso prévio da loja.",
      "Alguns descontos dependem de forma de pagamento (como PIX), cupom ou vendedor específico.",
      "Sempre confira frete, prazo e valor total no carrinho da loja antes de fechar o pedido.",
    ],
    keywords: [
      "preco",
      "valor",
      "frete",
      "estoque",
      "mudou",
      "diferente",
      "pix",
      "parcelamento",
      "carrinho",
    ],
    action: { label: "Explorar ofertas", to: "/ofertas" },
    quickSummary:
      "Preço, frete e estoque pertencem à loja e podem mudar. Confira o total no checkout.",
    featured: true,
  },
  {
    id: "ofertas-expirar",
    category: "Ofertas",
    question: "O que acontece se uma oferta expirar?",
    answer:
      "Ofertas expiradas ficam indisponíveis para compra. Confira preço, disponibilidade e condições diretamente na loja.",
    highlights: [
      "Quando uma oferta vence, o botão de resgate fica desativado para evitar cliques sem retorno.",
      "Você pode usar a busca para pesquisar o mesmo produto em outras lojas.",
    ],
    keywords: ["expirada", "expirou", "acabou", "encerrada", "indisponivel", "validade", "prazo"],
    action: { label: "Ver outras ofertas", to: "/ofertas" },
  },
  {
    id: "ofertas-verificado",
    category: "Ofertas",
    question: "O que significa uma oferta ou cupom verificado?",
    answer:
      "Significa que houve uma conferência na data registrada no catálogo, dentro das condições informadas naquele momento. Isso não garante que o preço, o estoque ou o cupom continuem válidos no futuro.",
    highlights: [
      "Selos de verificação e datas de conferência só aparecem quando há registro real no catálogo.",
      "Condições de loja mudam rápido — valide sempre antes de concluir o pagamento.",
    ],
    keywords: ["verificado", "conferido", "selo", "garantia", "data", "curadoria", "verdadeiro"],
    action: { label: "Entender como funciona", to: "/como-funciona" },
  },
  {
    id: "ofertas-nao-encontrei",
    category: "Ofertas",
    question: "Não encontrei o produto que procuro. O que faço?",
    answer:
      "Use a barra de busca no topo ou os filtros em Ofertas com termos mais amplos. Quando não houver correspondência no catálogo, você pode abrir a pesquisa diretamente nas páginas públicas das lojas.",
    keywords: ["buscar", "pesquisa", "nao achei", "procurar", "catalogo", "filtros", "categoria"],
    action: { label: "Ir para Ofertas", to: "/ofertas" },
  },
  {
    id: "cupons-validado",
    category: "Cupons",
    question: "Como saber se um cupom foi validado?",
    answer:
      "O status e a data da conferência aparecem quando registrados. Essa informação não garante preço ou disponibilidade futura; confira as condições na loja.",
    keywords: ["cupom", "validado", "conferencia", "ativo", "funciona", "status", "data"],
    action: { label: "Ver página de Cupons", to: "/cupons" },
  },
  {
    id: "cupons-nao-funciona",
    category: "Cupons",
    question: "E se o cupom não funcionar na loja?",
    answer:
      "Os códigos não são liberados pelo catálogo público sem elegibilidade ativa. Quando houver um cupom liberado ou link da promoção, consulte a loja para confirmar se o benefício segue válido e quais regras se aplicam.",
    highlights: [
      "Lojas podem encerrar campanhas antes do prazo previsto ao atingir o limite de usos.",
      "Confira letras maiúsculas, espaços extras e se o carrinho atende às regras da loja.",
    ],
    keywords: ["cupom", "codigo", "erro", "invalido", "nao aplica", "desconto", "checkout"],
    action: { label: "Consultar cupons", to: "/cupons" },
  },
  {
    id: "cupons-regras",
    category: "Cupons",
    question: "Quais regras podem impedir o uso de um cupom?",
    answer:
      "Cada loja define as próprias regras de elegibilidade. Mesmo um cupom ativo pode ser recusado se o carrinho não cumprir todas as condições exigidas pela campanha.",
    highlights: [
      "Valor mínimo do pedido (normalmente sem contar o valor do frete).",
      "Restrição por categoria, vendedor parceiro, aplicativo ou primeira compra na loja.",
      "Limite de uso por CPF, por conta ou acúmulo bloqueado com outras promoções.",
    ],
    keywords: ["regras", "valor minimo", "primeira compra", "app", "categoria", "cpf", "condicoes"],
    action: { label: "Ver cupons e condições", to: "/cupons" },
  },
  {
    id: "creditos-como-funcionam",
    category: "Créditos",
    question: "Como funcionam os créditos e resgates?",
    answer: `Os créditos são ganhos gratuitamente nas conquistas do clube e usados na interface para liberar ofertas e cupons. ${lowTierRule.sentence} ${highTierRule.sentence} ${couponRule.sentence}`,
    highlights: [
      "Até existir um controle definitivo no servidor, o saldo fica salvo no navegador, não tem valor financeiro e não envolve cobrança.",
      "Se você já resgatou uma oferta ou cupom neste navegador, não gasta créditos de novo para abrir o mesmo item.",
    ],
    keywords: [
      "creditos",
      "moeda",
      "resgate",
      "resgatar",
      "custo",
      "quanto custa",
      "gratis",
      "saldo",
    ],
    action: { label: "Ver minha conta", to: "/minha-conta" },
    quickSummary: `Grátis nas conquistas. ${lowTierRule.sentence} ${highTierRule.sentence} Sem cobrança.`,
    featured: true,
  },
  {
    id: "creditos-ganhar",
    category: "Créditos",
    question: "Como ganho créditos grátis no clube?",
    answer:
      "Você acumula créditos sem gastar nada ao criar sua conta e concluir as conquistas disponíveis na área Minha conta.",
    highlights: [
      `Criar sua conta: +${formatCreditCount(CREDIT_QUEST_REWARDS.signup)}.`,
      `Ativar sua conta pelo link de e-mail com WhatsApp dentro do prazo: +${formatCreditCount(CREDIT_QUEST_REWARDS.email)}.`,
      `Canais sociais (WhatsApp +${formatCreditCount(CREDIT_QUEST_REWARDS.whatsapp)} e Instagram +${formatCreditCount(CREDIT_QUEST_REWARDS.instagram)}): liberados assim que os canais oficiais estiverem ativos.`,
    ],
    keywords: ["ganhar", "conquistas", "bonus", "missao", "whatsapp", "instagram", "cadastro"],
    action: { label: "Criar conta", to: "/criar-conta" },
  },
  {
    id: "creditos-comprar",
    category: "Créditos",
    question: "Posso comprar créditos?",
    answer:
      "Não. A compra de créditos ainda está em breve e permanece desativada no pescapromo.com. Nenhum pagamento é processado aqui.",
    keywords: ["comprar", "pagar", "cartao", "pix", "recarga", "assinatura", "em breve", "plano"],
  },
  {
    id: "creditos-expiram",
    category: "Créditos",
    question: "Onde acompanho meu saldo e histórico de resgates?",
    answer:
      "Quando você entra na sua conta, o saldo aparece no topo da página e o extrato completo de conquistas e resgates fica em Minha conta. Nesta fase, o saldo fica guardado apenas no navegador atual e não sincroniza entre dispositivos.",
    keywords: [
      "saldo",
      "extrato",
      "historico",
      "sumiu",
      "outro celular",
      "dispositivo",
      "sincronizar",
    ],
    action: { label: "Abrir Minha conta", to: "/minha-conta" },
  },
  {
    id: "conta-criar",
    category: "Conta",
    question: "Como criar uma conta no pescapromo.com?",
    answer:
      "Informe seus dados no formulário de cadastro e confirme seu e-mail. A disponibilidade do cadastro e os próximos passos aparecem no próprio fluxo.",
    highlights: [
      "Você também pode entrar com Google quando o provedor estiver disponível na tela de acesso.",
      "Depois do cadastro, acompanhe o prazo de ativação por e-mail em Minha conta.",
    ],
    keywords: ["criar conta", "cadastro", "registrar", "inscrever", "email", "google", "ativar"],
    action: { label: "Ir para Criar conta", to: "/criar-conta" },
  },
  {
    id: "conta-dados",
    category: "Conta",
    question: "Preciso de conta para navegar pelas ofertas?",
    answer:
      "Não. Você pode pesquisar produtos e abrir páginas públicas das lojas sem criar conta. A conta reúne seu perfil, favoritos, histórico e ferramentas de acompanhamento.",
    keywords: ["preciso de conta", "visitante", "sem cadastro", "obrigatorio", "favoritos"],
    action: { label: "Ver ofertas sem cadastro", to: "/ofertas" },
  },
  {
    id: "conta-acesso",
    category: "Conta",
    question: "Como acesso minha conta ou recupero a senha?",
    answer:
      "Use o e-mail e a senha cadastrados na página Entrar. Se esquecer a senha, solicite a recuperação informando seu e-mail para receber as instruções quando o envio estiver ativo.",
    highlights: [
      "Por segurança, a tela de recuperação sempre mostra uma mensagem neutra sem revelar se o e-mail está cadastrado.",
      "Nunca compartilhe sua senha ou códigos de confirmação com terceiros.",
    ],
    keywords: ["login", "entrar", "senha", "esqueci", "recuperar", "redefinir", "acesso", "codigo"],
    action: { label: "Recuperar senha", to: "/recuperar-senha" },
  },
  {
    id: "conta-excluir",
    category: "Conta",
    question: "Posso excluir minha conta e meus dados?",
    answer:
      "Sim. Em Minha conta, na seção de Privacidade, você pode escolher “Solicitar exclusão da conta” e confirmar sua identidade com o código enviado ao e-mail cadastrado.",
    highlights: [
      "Na mesma seção, você também pode limpar as ferramentas locais salvas apenas neste navegador.",
      "Consulte a Política de privacidade para ver detalhes sobre retenção e direitos previstos na LGPD.",
    ],
    keywords: ["excluir", "apagar", "deletar", "cancelar conta", "encerrar", "lgpd", "dados"],
    action: { label: "Ler Política de privacidade", to: "/privacidade" },
  },
  {
    id: "compras-vende",
    category: "Compras nas lojas",
    question: "O pescapromo.com vende os produtos?",
    answer:
      "Não. O pescapromo.com ajuda você a encontrar oportunidades; a venda, o pagamento, a entrega e o atendimento são responsabilidade da loja indicada.",
    highlights: [
      "Não emitimos nota fiscal, não intermediamos pagamento e não alteramos pedidos feitos nas lojas.",
      "Ao clicar para ir à loja, você compra diretamente no ambiente oficial dela.",
    ],
    keywords: ["loja", "vende", "vendedor", "golpe", "confiavel", "site seguro", "nota fiscal"],
    action: { label: "Ver como funciona", to: "/como-funciona" },
    quickSummary: "Não somos loja. Você compra direto no site ou app oficial da loja responsável.",
    featured: true,
  },
  {
    id: "compras-onde",
    category: "Compras nas lojas",
    question: "Onde finalizo a compra?",
    answer:
      "A compra é finalizada no site ou aplicativo da loja. Confira as condições antes de pagar.",
    keywords: ["finalizar", "comprar", "checkout", "site da loja", "aplicativo", "pedido"],
    action: { label: "Ler Termos de uso", to: "/termos" },
  },
  {
    id: "compras-entrega",
    category: "Compras nas lojas",
    question: "Quem cuida da entrega, troca e garantia?",
    answer:
      "A loja onde a compra foi concluída. Prazos de entrega, trocas, devoluções, garantia e atendimento pós-venda seguem as políticas dessa loja.",
    highlights: [
      "Guarde o comprovante, o número do pedido e a nota fiscal emitidos pela loja.",
      "Em caso de atraso, defeito ou arrependimento, acione o suporte oficial da loja vendedora.",
    ],
    keywords: [
      "entrega",
      "frete",
      "atraso",
      "troca",
      "devolucao",
      "reembolso",
      "garantia",
      "defeito",
      "rastreio",
    ],
  },
  {
    id: "privacidade-afiliado",
    category: "Privacidade e segurança",
    question: "Como funciona um link de afiliado?",
    answer:
      "Os links de pesquisa abrem páginas públicas das lojas e não são links de afiliado. Links comerciais serão identificados antes do clique, quando houver, sem custo adicional para você pelo uso do link.",
    keywords: ["afiliado", "comissao", "como ganha dinheiro", "patrocinado", "anuncio", "link"],
    action: { label: "Ver Divulgação de afiliados", to: "/afiliados" },
  },
  {
    id: "privacidade-dados",
    category: "Privacidade e segurança",
    question: "O pescapromo.com pede dados de pagamento?",
    answer:
      "Nunca. Não informe dados de cartão ou senhas no pescapromo.com. Se decidir comprar, informe esses dados somente no ambiente da loja em que a compra será concluída.",
    highlights: [
      "Desconfie de qualquer mensagem fora do site pedindo PIX, senha ou número de cartão em nosso nome.",
      "As credenciais da sua conta trafegam apenas por envio seguro e nunca ficam visíveis na URL.",
    ],
    keywords: ["cartao", "pagamento", "pix", "boleto", "fraude", "golpe", "seguranca", "senha"],
    action: { label: "Ler Política de privacidade", to: "/privacidade" },
  },
  {
    id: "privacidade-cookies",
    category: "Privacidade e segurança",
    question: "Quais dados ficam salvos no meu navegador?",
    answer:
      "Sem conta, favoritos, histórico recente, preferências de cookies e o saldo local de créditos ficam apenas no seu dispositivo. A busca aqui na Central de ajuda também funciona 100% localmente, sem enviar o que você digita para servidores.",
    keywords: ["cookies", "navegador", "localstorage", "privacidade", "rastreamento", "historico"],
    action: { label: "Ver Política de cookies", to: "/cookies" },
  },
] as const;
