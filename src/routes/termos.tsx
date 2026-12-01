import { createFileRoute } from "@tanstack/react-router";
import { describeCouponCreditRule, describeProductCreditRule } from "@/config/business-rules";

import { LegalPage, type LegalSection } from "@/components/legal/legal-page";

import { SITE_URL } from "@/config/site";
const UPDATED_AT = "rascunho inicial";

const SECTIONS: LegalSection[] = [
  {
    id: "natureza-da-plataforma",
    title: "Natureza da plataforma",
    body: [
      "Nesta versão, a vitrine contém dados demonstrativos e a busca pode abrir páginas públicas das lojas. O EconomizAI ainda não publica ofertas verificadas, não compara preços automaticamente nem oferece resgate de cupons.",
      "Não vendemos produtos, não processamos pagamentos, não emitimos notas fiscais e não realizamos entregas. Qualquer compra ocorre no site da loja, sob os termos, preços e condições informados por ela.",
    ],
    bullets: [
      "Não somos loja, intermediador de pagamento nem representante comercial das lojas listadas.",
      "As marcas citadas pertencem aos respectivos titulares e são mencionadas apenas para identificar a origem da oferta.",
      "Produtos, preços, descontos, créditos e cupons mostrados como exemplos são fictícios e servem apenas para demonstrar a interface.",
    ],
  },
  {
    id: "uso-dos-creditos",
    title: "Uso dos créditos",
    body: [
      "O saldo e as regras de créditos exibidos na interface são demonstrativos. Não há compra, saldo real, débito ou resgate ativo nesta versão.",
      "Os valores abaixo são exemplos de uma experiência planejada. Se o recurso for ativado, as regras serão informadas antes de qualquer uso.",
    ],
    bullets: [
      `Exemplo: ${describeProductCreditRule("low").range} custariam ${describeProductCreditRule("low").cost}; ${describeProductCreditRule("high").range}, ${describeProductCreditRule("high").cost}.`,
      `Exemplo: ${describeCouponCreditRule().sentence}`,
      "Se créditos vierem a ser ativados, seu uso não garantirá estoque, preço, aprovação do pedido ou êxito da compra.",
      "Nenhuma cobrança ou alteração de saldo acontece nesta versão.",
    ],
  },
  {
    id: "redirecionamentos-externos",
    title: "Redirecionamentos externos",
    body: [
      "Nesta versão, as pesquisas públicas abrem páginas das lojas; não existe fluxo de resgate. Ao acessar uma loja, aplicam-se os termos, a política de privacidade e as regras de compra do destino.",
      "As pesquisas nas lojas não usam links de afiliado nesta etapa.",
    ],
    bullets: [
      "Não controlamos o conteúdo, a disponibilidade nem as práticas de sites de terceiros.",
      "Recomendamos conferir preço final, frete, prazo, vendedor e política de troca diretamente na loja antes de finalizar a compra.",
    ],
  },
  {
    id: "responsabilidade-das-lojas",
    title: "Responsabilidade das lojas",
    body: [
      "A relação de consumo se estabelece entre você e a loja que efetua a venda. Cabe à loja a responsabilidade por cobrança, faturamento, entrega, garantia, troca, devolução, atendimento pós-venda e cumprimento das condições anunciadas.",
      "O canal de atendimento do EconomizAI ainda não está ativo. Não temos poder para alterar pedidos, reembolsar valores ou interferir em decisões da loja.",
    ],
  },
  {
    id: "disponibilidade-de-ofertas",
    title: "Disponibilidade de ofertas",
    body: [
      "Não há ofertas nem cupons publicados no catálogo público nesta versão. Os exemplos da vitrine não são ofertas ativas e não devem ser usados como cotação ou confirmação de validade.",
      "Quando houver conteúdo publicado, preços, descontos, estoques, prazos e condições serão definidos pelas lojas e poderão mudar ou terminar a qualquer momento.",
    ],
    bullets: [
      "Cupons podem ter limites de uso, valor mínimo, restrição de categoria, região ou primeiro pedido.",
      "Erros evidentes de preço ou digitação podem ser corrigidos ou removidos sem aviso.",
      "A plataforma também pode ficar temporariamente indisponível por manutenção ou fatores técnicos.",
    ],
  },
  {
    id: "conduta-do-usuario",
    title: "Conduta do usuário",
    body: [
      "Você concorda em usar a plataforma de boa-fé, respeitando a legislação aplicável e os direitos de terceiros.",
    ],
    bullets: [
      "Não utilizar robôs, scripts, raspagem em massa ou qualquer automação que sobrecarregue ou contorne a plataforma.",
      "Não tentar burlar o sistema de créditos, criar contas em duplicidade ou explorar falhas em benefício próprio.",
      "Não reproduzir, revender ou redistribuir conteúdo, códigos de cupom e bases de dados sem autorização.",
      "Não inserir conteúdo ilícito, ofensivo, enganoso ou que viole direitos de propriedade intelectual.",
      "Manter seus dados de acesso em sigilo quando o cadastro estiver disponível.",
    ],
  },
  {
    id: "suspensao-de-conta",
    title: "Suspensão de conta",
    body: [
      "Quando o sistema de contas estiver disponível, poderemos limitar, suspender ou encerrar o acesso diante de indícios razoáveis de fraude, abuso do sistema de créditos, violação destes termos ou risco à segurança da plataforma e de outros usuários.",
      "Sempre que possível e adequado, a medida será comunicada e você poderá apresentar contestação pelos canais de contato. Créditos consumidos de forma abusiva podem ser revertidos ou cancelados.",
    ],
  },
  {
    id: "alteracoes-dos-termos",
    title: "Alterações dos termos",
    body: [
      "Este documento pode ser atualizado para refletir mudanças no produto, em parcerias ou na legislação. A versão vigente será sempre a publicada nesta página, com a respectiva data de referência.",
      "Mudanças significativas serão sinalizadas na plataforma. O uso contínuo após a atualização indica ciência do texto vigente.",
    ],
  },
  {
    id: "contato",
    title: "Contato",
    body: [
      "O formulário da página de contato é uma demonstração: ele valida os campos no navegador, mas não envia mensagens nem solicitações.",
      "Os canais oficiais de atendimento serão publicados quando o serviço estiver ativo.",
    ],
  },
];

export const Route = createFileRoute("/termos")({
  head: () => {
    const title = "Termos de uso | EconomizAI";
    const description =
      "Termos de uso provisórios do EconomizAI: natureza da plataforma, créditos, redirecionamentos, responsabilidade das lojas e conduta do usuário.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `${SITE_URL}/termos` },
        { property: "og:image", content: `${SITE_URL}/og-descontai.jpg` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: `${SITE_URL}/og-descontai.jpg` },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/termos` }],
    };
  },
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Termos de uso"
      description="Como o EconomizAI funciona, o que os créditos representam e quais são as responsabilidades de cada parte na jornada até a loja."
      updatedAt={UPDATED_AT}
      sections={SECTIONS}
    />
  );
}
