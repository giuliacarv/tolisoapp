import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgePercent } from "lucide-react";

import { LegalPage, type LegalSection } from "@/components/legal/legal-page";

import { SITE_URL } from "@/config/site";
const UPDATED_AT = "rascunho inicial";

const SECTIONS: LegalSection[] = [
  {
    id: "status-atual",
    title: "Situação atual",
    body: [
      "As buscas externas disponíveis nesta versão abrem páginas públicas das lojas e não são links de afiliado. O catálogo conectado ainda não tem ofertas ou cupons publicados, portanto esta versão não gera comissões por compras.",
      "Esta página descreve como a informação será apresentada caso uma relação comercial seja ativada no futuro.",
    ],
  },
  {
    id: "comissao-futura",
    title: "Se uma comissão for ativada",
    body: [
      "A relação comercial, a origem da remuneração e qualquer impacto na compra serão explicados antes da ativação. A presença de uma oferta na plataforma não significará que ela é a melhor do mercado naquele momento.",
    ],
  },
  {
    id: "responsabilidade-da-loja",
    title: "A loja é responsável pela venda",
    body: [
      "A compra é concluída no site da loja indicada. Cobrança, faturamento, entrega, garantia, troca, devolução e atendimento pós-venda são de responsabilidade exclusiva da loja vendedora.",
      "O EconomizAI não processa pagamentos, não emite nota fiscal e não pode alterar, cancelar ou reembolsar pedidos.",
    ],
  },
  {
    id: "ofertas-podem-mudar",
    title: "Ofertas podem mudar",
    body: [
      "Preços, descontos, estoques, prazos e regras de cupom são definidos pelas lojas e podem mudar ou encerrar a qualquer momento, sem aviso prévio.",
      "Confira sempre as condições finais na página do produto, antes de concluir a compra.",
    ],
  },
  {
    id: "redirecionamento-identificado",
    title: "O redirecionamento será identificado",
    body: [
      "Os links de pesquisa abrem páginas externas da loja indicada. Se uma relação de afiliado vier a ser ativada, ela será identificada junto ao respectivo link.",
    ],
  },
  {
    id: "cookies-afiliados",
    title: "Cookies de afiliados",
    body: [
      "Esta versão não carrega rastreadores de afiliados. Se essa tecnologia for adotada no futuro, a categoria correspondente permanecerá desativada até que o usuário consinta.",
    ],
    extra: (
      <p className="text-fluid-sm leading-[1.8] text-muted-foreground">
        Detalhes por categoria estão na{" "}
        <Link
          to="/cookies"
          className="font-semibold text-foreground underline-offset-4 hover:underline"
        >
          Política de cookies
        </Link>
        .
      </p>
    ),
  },
  {
    id: "contato-afiliados",
    title: "Contato",
    body: [
      "O formulário de contato está em demonstração e não encaminha mensagens. Não há atendimento por esse canal nesta versão.",
    ],
  },
];

export const Route = createFileRoute("/afiliados")({
  head: () => {
    const title = "Links de afiliados e transparência | Tô Liso";
    const description =
      "Nesta versão, buscas públicas nas lojas não são links afiliados e o catálogo ainda não gera comissões por compras.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `${SITE_URL}/afiliados` },
        { property: "og:image", content: `${SITE_URL}/og-descontai.jpg` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: `${SITE_URL}/og-descontai.jpg` },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/afiliados` }],
    };
  },
  component: AffiliateDisclosurePage,
});

function AffiliateDisclosurePage() {
  return (
    <LegalPage
      eyebrow="Transparência"
      title="Como o Tô Liso se mantém."
      description="Status atual dos links externos e como eventuais relações comerciais serão identificadas antes de serem ativadas."
      updatedAt={UPDATED_AT}
      sections={SECTIONS}
      intro={
        <div className="sol-card flex items-start gap-4 border border-primary/25 p-6">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
            <BadgePercent className="size-5" strokeWidth={2.2} aria-hidden />
          </span>
          <p className="text-sm leading-relaxed text-pretty text-foreground">
            As pesquisas nas lojas nesta versão não são afiliadas. Se uma relação comercial for
            ativada no futuro, ela será explicada e identificada junto aos links correspondentes.
          </p>
        </div>
      }
    />
  );
}
