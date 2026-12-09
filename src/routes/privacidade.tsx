import { createFileRoute, Link } from "@tanstack/react-router";

import { LegalPage, type LegalSection } from "@/components/legal/legal-page";

import { SITE_URL } from "@/config/site";
const UPDATED_AT = "07/12/2026 (gestão da conta e retenção)";

const SECTIONS: LegalSection[] = [
  {
    id: "dados-coletados",
    title: "Dados tratados pelo serviço",
    body: [
      "Ao criar ou usar uma conta, os dados necessários à autenticação são enviados ao servidor e ao Supabase independente. Na área da conta, o titular pode salvar nome, favoritos e até 12 produtos vistos recentemente. A confirmação e a recuperação por e-mail ainda não foram validadas com SMTP próprio, então o serviço de contas não está liberado ao público.",
      "O formulário de contato não envia nem armazena mensagens. Créditos, pagamentos, resgates, análise de audiência e comunicações de marketing não estão ativos.",
    ],
    bullets: [
      "Dados de cadastro: nome, e-mail e credenciais processadas pelo Supabase Auth, além da versão e data de aceite dos termos informadas no cadastro.",
      "Dados de uso da conta: identificadores de produtos favoritos e até 12 produtos vistos recentemente, com a data da visualização.",
      "Ferramentas locais vinculadas à conta: metas de preço, cupons salvos, listas personalizadas, categorias de interesse e favoritos simbólicos, guardados apenas no navegador.",
      "Contato: os dados inseridos no formulário não são transmitidos nem armazenados. A exclusão da própria conta pode ser iniciada em Minha conta; os demais pedidos de privacidade ainda não têm canal oficial publicado.",
      "Dados técnicos: provedores de infraestrutura podem registrar endereço IP, navegador, dispositivo e eventos de autenticação ou acesso, conforme a configuração e as políticas aplicáveis.",
      "Preferências salvas no seu próprio dispositivo: filtros, favoritos e itens vistos recentemente.",
    ],
  },
  {
    id: "finalidade",
    title: "Finalidade",
    body: [
      "Na implementação atual, os dados da conta são tratados para autenticação e para os recursos que o titular escolhe usar. As demais finalidades abaixo permanecem fora dos recursos ativos desta versão.",
    ],
    bullets: [
      "Criar e manter a conta e autenticar o acesso.",
      "Salvar nome, favoritos e produtos vistos na conta, conforme ação do titular.",
      "Verificar a sessão no servidor e limitar o acesso aos dados da conta pelas regras do banco.",
      "Exibir o catálogo público e links de consulta externa. O pescapromo.com não envia o cadastro para as lojas.",
      "Saldo ou débito de créditos, pagamentos, resgates, análise de audiência e marketing não estão ativos.",
    ],
  },
  {
    id: "base-de-tratamento",
    title: "Base de tratamento",
    body: [
      "Cada finalidade se apoia em uma base legal prevista na Lei Geral de Proteção de Dados (Lei nº 13.709/2018). A indicação abaixo é preliminar e será confirmada na revisão jurídica.",
    ],
    bullets: [
      "Execução de contrato: indicação preliminar para criação e manutenção da conta e uso das funções solicitadas pelo titular.",
      "Cumprimento de obrigação legal ou regulatória: guarda de registros de acesso e atendimento a autoridades competentes.",
      "Legítimo interesse: segurança e funcionamento do serviço, sujeitos à revisão das expectativas dos titulares antes da abertura ao público.",
      "Consentimento: cookies não essenciais, caso sejam ativados futuramente. Análise e publicidade permanecem desativadas nesta versão.",
    ],
  },
  {
    id: "armazenamento",
    title: "Armazenamento",
    body: [
      "Visitantes mantêm favoritos, histórico, tema e escolha de cookies neste navegador. Com uma conta conectada, o perfil e os identificadores de produtos favoritos ou vistos recentemente são persistidos no Supabase independente. Metas de preço, cupons salvos, listas personalizadas, categorias de interesse e favoritos simbólicos ligados à conta permanecem apenas no armazenamento local, separados por usuário e sem sincronização entre dispositivos. A importação de favoritos locais e de até 12 itens do histórico do navegador depende de ações explícitas no painel; as cópias locais permanecem no dispositivo.",
      "O Supabase independente está configurado na região us-east-2. A publicação na Netlify e o canal operacional para solicitações de privacidade ainda estão em preparação e serão confirmados antes da abertura ao público.",
    ],
  },
  {
    id: "seguranca",
    title: "Segurança",
    body: [
      "No fluxo de conta implementado, a sessão é verificada no servidor, os cookies de autenticação usam HttpOnly e o banco restringe dados privados por usuário com RLS. O provedor de autenticação armazena as credenciais; o app não recebe nem persiste senhas em texto aberto.",
      "A implantação pública e a entrega de e-mails de confirmação e recuperação ainda não foram validadas. Essas medidas não eliminam todos os riscos; a operação e a resposta a incidentes precisam de revisão antes da abertura ao público.",
    ],
  },
  {
    id: "compartilhamento",
    title: "Compartilhamento",
    body: [
      "Não vendemos dados pessoais. O compartilhamento ocorrerá apenas quando necessário e limitado ao mínimo indispensável.",
    ],
    bullets: [
      "Supabase independente: autenticação e armazenamento dos dados privados da conta. SMTP próprio e hospedagem pública ainda não foram configurados para produção.",
      "Lojas e redes de afiliados: ao clicar em um link de saída, a loja de destino passa a tratar seus dados sob a política dela. Não enviamos seu cadastro para as lojas.",
      "Autoridades públicas: mediante requisição legal, ordem judicial ou para defesa de direitos.",
      "Operações societárias: em caso de reorganização, mantendo as mesmas finalidades e informando os titulares.",
    ],
  },
  {
    id: "direitos-do-titular",
    title: "Direitos do titular",
    body: [
      "Os direitos previstos na LGPD podem ser exercidos sem custo. Para excluir a própria conta, acesse Minha conta, escolha “Solicitar exclusão da conta” e confirme a identidade pelo código enviado ao e-mail cadastrado. O formulário de contato não recebe pedidos de privacidade; os demais pedidos ainda não têm canal oficial publicado.",
    ],
    bullets: [
      "Confirmação da existência de tratamento e acesso aos dados.",
      "Correção de dados incompletos, inexatos ou desatualizados.",
      "Anonimização, bloqueio ou eliminação de dados desnecessários ou tratados em desconformidade.",
      "Portabilidade e informação sobre compartilhamentos realizados.",
      "Revogação do consentimento e oposição a tratamentos baseados em legítimo interesse.",
      "Eliminação dos dados tratados com base em consentimento, ressalvadas as hipóteses de guarda obrigatória.",
    ],
  },
  {
    id: "retencao",
    title: "Retenção",
    body: [
      "Os dados serão mantidos apenas pelo tempo necessário às finalidades informadas ou ao cumprimento de obrigações legais.",
    ],
    bullets: [
      "Dados ativos da conta: quando a exclusão for confirmada, o acesso e os dados de cadastro no provedor de autenticação, perfil, favoritos e histórico vinculados à conta são removidos do sistema ativo. Não há um período adicional genérico de retenção para esses dados.",
      "Retenção legal: dados específicos podem ser conservados quando uma obrigação legal ou regulatória exigir, limitados à finalidade e ao período aplicáveis, com acesso restrito.",
      "Registros de acesso a aplicações: o art. 15 do Marco Civil prevê guarda por seis meses para provedores constituídos como pessoa jurídica que exerçam essa atividade de forma organizada, profissionalmente e com fins econômicos. O enquadramento do serviço e os registros efetivamente mantidos ainda estão em validação; esse prazo não se aplica automaticamente a todos os logs.",
      "Cópias de segurança: a exclusão de dados ativos não apaga individualmente cópias técnicas mantidas pelo provedor; elas podem permanecer até o ciclo de expiração configurado para o serviço.",
      "Dados locais: o navegador atual remove as ferramentas e os favoritos simbólicos ligados à conta quando a exclusão é concluída e o armazenamento está acessível. Em outros dispositivos, esses dados permanecem até que sejam apagados naquele navegador. Preferências de visitante e escolha de cookies não são apagadas pela exclusão da conta.",
      "O formulário de contato não recebe nem retém pedidos de privacidade. Os demais pedidos ainda não têm canal oficial publicado.",
    ],
  },
  {
    id: "cookies",
    title: "Cookies",
    body: [
      "Utilizamos armazenamento local e cookies essenciais para manter a interface funcionando e registrar a sua própria escolha de consentimento. Categorias de preferências, análise e publicidade/afiliados permanecem desativadas até autorização expressa.",
      "Nenhuma ferramenta de análise ou rastreamento publicitário está ativa nesta versão.",
    ],
    extra: (
      <p className="text-fluid-sm leading-[1.8] text-muted-foreground">
        Os detalhes por categoria estão na{" "}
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
    id: "contato-responsavel",
    title: "Contato do responsável",
    body: [
      "A exclusão da própria conta pode ser feita em Minha conta, com confirmação de identidade pelo e-mail cadastrado. O formulário da página de contato não encaminha outras solicitações relacionadas a dados pessoais.",
      "O encarregado pelo tratamento de dados (DPO) e os canais oficiais para os demais pedidos ainda não foram publicados. Não informe dados pessoais no formulário de contato.",
    ],
  },
];

export const Route = createFileRoute("/privacidade")({
  head: () => {
    const title = "Política de privacidade | pescapromo.com";
    const description =
      "Política provisória do pescapromo.com: dados tratados pelos recursos de conta disponíveis, segurança, retenção e direitos do titular.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `${SITE_URL}/privacidade` },
        { property: "og:image", content: `${SITE_URL}/og-descontai.jpg` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: `${SITE_URL}/og-descontai.jpg` },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/privacidade` }],
    };
  },
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Política de privacidade"
      description="Como os dados são tratados nos recursos atuais e o que ainda está pendente antes da abertura ao público."
      updatedAt={UPDATED_AT}
      sections={SECTIONS}
    />
  );
}
