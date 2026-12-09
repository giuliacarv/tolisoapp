# Tô Liso

<p align="center">
  <img src="docs/assets/readme-cover.svg" alt="Tô Liso — Todo mundo fica liso. Só não precisa pagar caro." width="1200" />
</p>

<p align="center">
  <strong>Aplicação web para descoberta de produtos, pesquisa nas lojas e curadoria de ofertas.</strong><br />
  Interface Solaris, contas de usuário e uma central administrativa em evolução.
</p>

<p align="center">
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-20252B?style=for-the-badge&amp;logo=react&amp;logoColor=61DAFB" alt="React 19" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5-20252B?style=for-the-badge&amp;logo=typescript&amp;logoColor=3178C6" alt="TypeScript 5" /></a>
  <a href="https://bun.sh/"><img src="https://img.shields.io/badge/Bun-runtime-20252B?style=for-the-badge&amp;logo=bun&amp;logoColor=FBF0DF" alt="Bun" /></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind-4-20252B?style=for-the-badge&amp;logo=tailwindcss&amp;logoColor=38BDF8" alt="Tailwind CSS 4" /></a>
</p>

<p align="center">
  <a href="#visão-do-produto">Produto</a> ·
  <a href="#início-rápido">Início rápido</a> ·
  <a href="#arquitetura">Arquitetura</a> ·
  <a href="#qualidade">Qualidade</a> ·
  <a href="#documentação">Documentação</a>
</p>

## Visão do produto

**Tô Liso** é o clube de quem não gosta de pagar caro. O projeto reúne navegação por produtos,
categorias e lojas, pesquisa externa e favoritos, com uma base técnica para operar um catálogo
com curadoria humana. A compra acontece na loja responsável.

O código combina uma experiência pública sem cadastro obrigatório com uma área de conta e um
painel de operação editorial. **pescaoferta.com** é o nome legado presente em documentos, variáveis
e identificadores internos; a marca pública é Tô Liso.

| Descobrir                                               | Guardar                                                               | Operar                                                                           |
| ------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Home Solaris, catálogo, filtros e detalhes de produtos. | Favoritos e histórico local; integração de conta para dados privados. | Captura, cadastro manual, edição, revisão e publicação no painel administrativo. |

<details>
<summary><strong>Ver a interface pública</strong></summary>

Captura de referência da suíte visual no Windows, em largura de 1920 px. O conjunto simbólico
de produtos permite verificar a interface; a imagem não comprova preços, estoque, parceria ou
disponibilidade comercial. Para conhecer a versão local atual, siga o início rápido.

![Homepage Tô Liso no tema Solaris, com busca, categorias e vitrine de produtos](tests/visual/__screenshots__/responsive-extremes.spec.ts-snapshots/home-wide-1920-wide-1920-win32.png)

</details>

### Estado de implementação

O projeto está em desenvolvimento. A presença de código e os testes locais não substituem a
homologação de dados, autenticação e hospedagem no ambiente final.

| Área                            | O que existe                                                                                        | Limite atual                                                                                                                                                         |
| ------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Experiência pública             | Home, busca nas lojas, listagens, filtros e detalhes.                                               | Fonte comercial e condições de cada oferta ainda precisam de comprovação.                                                                                            |
| Catálogo                        | Serviços tipados e leitura do Supabase.                                                             | Sem fonte configurada ou após uma consulta bem-sucedida com zero produtos, usa somente o conjunto simbólico existente. Erros continuam visíveis, com nova tentativa. |
| Favoritos e histórico           | Persistência local para visitantes e integração privada por conta.                                  | Produtos simbólicos ficam no navegador, separados por usuário; não sincronizam entre dispositivos.                                                                   |
| Conta                           | E-mail/senha, confirmação por código, recuperação, OAuth Google, perfil e ferramentas de segurança. | Entrega de e-mail, provedor Google e jornadas reais ainda dependem de configuração e homologação.                                                                    |
| Administração                   | Login, captura, editor, revisão, mídia, cupons e distribuição.                                      | RPCs de workspace e permissões estão aplicadas; o código ainda precisa ser publicado e a jornada autenticada homologada.                                             |
| IA administrativa               | Enriquecimento opcional com configuração no servidor e controle de orçamento.                       | Depende de ativação e credenciais; não representa comparação automática de preços ou IA pública operacional.                                                         |
| Créditos, pagamentos e resgates | Fora da operação pública atual.                                                                     | Sem saldo, débito ou benefício transacional real. Cupons simbólicos também ficam fora da superfície pública.                                                         |

Os produtos simbólicos podem preencher a vitrine pública conforme a decisão editorial vigente,
sem rótulos de demonstração. Permanecem identificados no código e nos testes; não são fonte
comercial real. Consulte o [estado atual](_bmad-output/current-state.md) para evidências datadas
e o [backlog canônico](_bmad-output/backlog.md) para dependências e próximos passos.

## Início rápido

Requisitos: [Bun](https://bun.sh/) e [Node.js](https://nodejs.org/) **22.12+**, ou **24+**.
Use Bun como gerenciador de pacotes; as dependências estão fixadas em `bun.lock`.

```sh
git clone https://github.com/giuliacarv/tolisoapp.git
cd tolisoapp
bun install --frozen-lockfile
bun run dev
```

Abra **[http://127.0.0.1:8080](http://127.0.0.1:8080)**. Sem configuração Supabase, a interface
pública usa os produtos simbólicos existentes. Para testar autenticação e dados remotos,
configure o ambiente abaixo.

Se a porta estiver ocupada, defina `PESCAOFERTA_DEV_PORT` antes de iniciar o servidor:

```powershell
$env:PESCAOFERTA_DEV_PORT = "8081"
bun run dev
```

### Configuração do ambiente

Copie [`.env.example`](.env.example) para `.env.local`, arquivo ignorado pelo Git, e preencha
somente os valores necessários à jornada que vai testar.

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
VITE_SITE_URL=
```

| Variável                        | Finalidade                                                                                                                                                             |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`             | URL do projeto Supabase independente.                                                                                                                                  |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave pública do projeto. `VITE_SUPABASE_ANON_KEY` é a alternativa legada.                                                                                             |
| `VITE_SITE_URL`                 | Origem pública, sem barra final. No build Netlify, `URL` é a alternativa automática.                                                                                   |
| `SUPABASE_SECRET_KEY`           | Chave privada do servidor para operações Auth admin e mídia privada; o workspace de `/admin` usa RPCs vinculadas à sessão autenticada. No dev local, use `.env.local`. |

Variáveis `VITE_*` entram no bundle do navegador. Nunca coloque nelas chaves secretas,
service role, credenciais SMTP ou tokens de IA. Configuração parcial ou inválida do catálogo
deve gerar erro, sem ocultar a falha com produtos simbólicos.

O servidor local carrega variáveis sem prefixo `VITE_` de `.env.local` somente no processo
do servidor; a chave privada não é incluída no bundle do navegador.

Os requisitos de Auth, RLS, templates de e-mail e SQL estão em [db/README.md](db/README.md).
A autenticação real exige o provedor e os callbacks configurados no Supabase; iniciar o app
localmente não configura esses serviços.

<details>
<summary><strong>Painel administrativo em ambiente local</strong></summary>

O sandbox administrativo exige desenvolvimento local, acesso por `localhost` ou `127.0.0.1`,
ausência de configuração Supabase e a variável explícita:

```powershell
$env:ADMIN_LOCAL_SANDBOX = "true"
bun run dev
```

Acesse `/admin/login`. A entrada local exige uma ação explícita na tela; não cria uma sessão
real do Supabase. Com backend configurado, a autorização usa sessão verificada e operador ativo,
sem fallback para o sandbox. Esse modo não funciona em produção.

Contratos, fatias e evidências: [painel administrativo — ECO-P1-04](_bmad-output/specs/ECO-P1-04-admin/README.md).

</details>

<details>
<summary><strong>Lançador opcional para Windows</strong></summary>

```sh
bun run build:local-launcher
```

Gera `pescaoferta.com Local.pyw`, um atalho na Área de Trabalho e um atalho na pasta Inicializar.
O lançador inicia o servidor na porta 8080, abre o navegador e mostra controles para parar o
processo e consultar o log. Ele respeita as variáveis públicas do `.env.local`.

Para desativar a inicialização automática, remova `pescaoferta.com Local.lnk` da pasta Inicializar.

</details>

## Arquitetura

**React 19 + TypeScript · TanStack Start / Router / Query · Vite · Tailwind CSS 4 · Supabase · Netlify**

O SSR usa o adaptador oficial Netlify. Solaris é o design system compartilhado; `/` renderiza
`Homepage3View`. Regras de domínio, acesso a dados e apresentação têm responsabilidades distintas.

```text
src/
├── domain/       Regras puras, validação e contratos de negócio
├── services/     Catálogo, integrações e funções de servidor
├── hooks/        Orquestração, estado e cache
├── components/   Interface pública, conta e administração
│   └── home3/    Componentes do tema Solaris
├── routes/       Páginas e rotas tipadas
└── config/       Configuração do site e regras compartilhadas
db/              SQL, RLS, templates e verificações de isolamento
tests/           Testes unitários e jornadas visuais
docs/            Marca, copy, documentação técnica e materiais legais
_bmad-output/    Requisitos, decisões, status, backlog e especificações
```

Credenciais privadas e operações sensíveis ficam no servidor. A camada de serviços mantém contratos
tipados e distingue ausência de configuração, catálogo vazio e falha de integração. As regras
de apresentação dos créditos têm fonte única em `src/config/business-rules.ts`.

Detalhes e decisões: [arquitetura do projeto](_bmad-output/architecture.md).

## Qualidade

| Comando                      | Verificação                                             |
| ---------------------------- | ------------------------------------------------------- |
| `bunx tsc --noEmit`          | Tipos TypeScript.                                       |
| `bun run lint`               | ESLint e regras de formatação.                          |
| `bunx vitest run`            | Regras de domínio, serviços e contratos.                |
| `bun run build`              | Build client/SSR com adaptador Netlify.                 |
| `bun run test:visual`        | Jornadas de navegador, acessibilidade e responsividade. |
| `bun run catalog:check`      | Leitura do catálogo configurado, sem escrita de dados.  |
| `bun run check:agent-skills` | Paridade entre skills canônicas e o espelho Claude.     |

Os testes visuais cobrem desktop, mobile e extremos de **280 px** e **1920 px**. A configuração
padrão isola o estado administrativo, desativa IA e não usa credenciais públicas do backend.
Instale o Chromium do Playwright, se necessário, com `bunx playwright install chromium`.

`PW_LIVE_BACKEND=1` permite uma execução explícita com o backend configurado. Alvos externos
excluem os testes administrativos de escrita. Nunca use usuários ou ofertas fictícias no
ambiente real para preencher snapshots.

O workflow [MVP quality gate](.github/workflows/mvp-quality.yml) executa tipos, lint, testes
unitários e build nos PRs para `main`. A suíte visual é uma verificação separada. Resultados
e limitações de cada execução ficam no [registro de estado](_bmad-output/current-state.md).

## Infraestrutura e publicação

A infraestrutura escolhida é **Supabase direto + Netlify**, na conta autorizada do app.
O [netlify.toml](netlify.toml) define `bun run build`, saída `dist/client` e Node 22; o adaptador
oficial prepara o SSR, sem rewrite de SPA.

O projeto não usa Lovable para banco, autenticação, hospedagem, ferramentas ou telemetria.
Referências históricas não autorizam reativar serviços ou sincronização. Antes de publicar
na branch anteriormente conectada, confirme que o vínculo antigo foi desligado e preserve
o histórico Git publicado.

Há pendências de acesso à conta de hospedagem autorizada e de homologação no host final.
Siga o [checklist de lançamento](_bmad-output/release-checklist.md) e o estado canônico antes
de alterar infraestrutura ou publicar uma versão.

## 🔀 Fluxo de revisão

O repositório permanece público no GitHub gratuito, conforme a decisão da
Giulia em 08/12/2026, para manter as regras remotas de branches ativas sem
contratar GitHub Pro. Nunca versione segredos ou dados privados.

Somente `main` e `aprovar` são permitidas. Todo trabalho vai para `aprovar`;
O PR (pedido de revisão) incorpora melhorias ou correções na `main` quando
`aprovar` contém todo o histórico atual de `main`, não há conflitos e os
gates de qualidade passam, conforme a autorização condicional da Giulia.
Após o merge, `aprovar` é sincronizada com `main`; podem ficar iguais até
a próxima evolução. O histórico nunca é reescrito.
É proibido criar branches por tarefa, agente ou sessão. As branches antigas
serão preservadas até uma decisão explícita sobre sua remoção.

```mermaid
flowchart LR
    A["Agente trabalha"] --> B["aprovar"]
    B --> C["Giulia revisa o PR"]
    C --> D["main aprovada"]
    classDef agente fill:#E0E7FF,stroke:#4F46E5,color:#1E1B4B
    classDef revisao fill:#FEF3C7,stroke:#D97706,color:#78350F
    classDef pessoa fill:#FCE7F3,stroke:#DB2777,color:#831843
    classDef aprovado fill:#D1FAE5,stroke:#059669,color:#064E3B
    class A agente
    class B revisao
    class C pessoa
    class D aprovado
```

Ative as proteções locais em cada clone:

```sh
git config core.hooksPath .githooks
```

Pró: histórico e revisão ficam centralizados. Contra: edições simultâneas na
`aprovar` exigem coordenação. As regras completas e os limites das proteções
estão em [RULES_GITHUB.md](RULES_GITHUB.md).

## 🗞️ Atualizações

09/12/2026 · Claude · Container do site com 90% da largura da tela em desktop (a partir de 1024px), com teto de 180rem.
Ajuste só de layout, sem alterar textos; baselines da home mantidas e 18/18 dos extremos responsivos passando.

09/12/2026 · Claude · Baselines Linux da home (280 e 1920 px) alinhadas ao
redesign Feira; o teste de extração Steam deixou de depender de DNS real. O
lote anterior entrou na `main` pelo [PR #12](https://github.com/giuliacarv/tolisoapp/pull/12).
Sem deploy, migration ou escrita de dados.

08/12/2026 · Claude · Redesign Feira aplicado nas telas públicas, com carrinho, créditos e resgate.
Os créditos ficam só no navegador, sem regra no servidor, e a compra de créditos aparece como em breve.

08/12/2026 · Codex · Affiliate Link Engine no editor de ofertas. A Shopee usa a Open API oficial e aguarda teste autorizado. O Mercado Livre tem parametrização para teste administrativo e aceita links oficiais manuais. Consulte o [guia de operação](_bmad-output/specs/ECO-P1-04-admin/affiliate-link-engine.md).

08/12/2026 · Codex · Corrigida em produção a falha de inicialização do
painel administrativo. A sessão owner abriu o workspace após o deploy; isso
não comprova a homologação completa de criação, revisão ou publicação.

08/12/2026 · Codex · Republicação do lote existente de navegação global,
busca, favoritos, temas e ajustes de conta. Resultados e limites de validação
ficam no PR de entrega; não altera o estado operacional de recursos remotos.

08/12/2026 · Codex · Republicação das evidências de Auth QA: magic links,
limites de envio e pendências de configuração. Lote somente documental;
o exemplo QA também documenta uma variável de criptografia vazia, sem segredo.
homologação administrativa permanece pendente. O lote anterior foi
incorporado à `main` pelo [PR #5](https://github.com/giuliacarv/tolisoapp/pull/5).

Consulte o [CHANGELOG](CHANGELOG.md) para o lote de revisão e o
[estado atual](_bmad-output/current-state.md) para os resultados e bloqueios.

## Documentação

| Quero…                                | Começar por…                                                                                                     |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Entender o estágio do projeto         | [Índice canônico](_bmad-output/README.md) e [estado atual](_bmad-output/current-state.md)                        |
| Consultar escopo e prioridades        | [PRD](_bmad-output/prd-mvp.md) e [backlog](_bmad-output/backlog.md)                                              |
| Trabalhar no banco e na autenticação  | [Banco independente](db/README.md) e [templates Auth](db/auth-templates/README.md)                               |
| Evoluir o painel administrativo       | [Especificação ECO-P1-04](_bmad-output/specs/ECO-P1-04-admin/README.md)                                          |
| Entender a voz e os textos do produto | [Identidade verbal](docs/brand/01_BRAND_VOICE.md) e [mapa de copy](docs/copywriting/00_MAPA_DE_IMPLEMENTACAO.md) |
| Validar uma entrega                   | [Matriz de testes](_bmad-output/test-matrix.md) e [checklist de lançamento](_bmad-output/release-checklist.md)   |
| Desenvolver com agentes               | [AGENTS.md](AGENTS.md) e [skill de engenharia](.agents/skills/pescaoferta-engineering/SKILL.md)                    |

### Como contribuir

Leia [RULES_GITHUB.md](RULES_GITHUB.md), trabalhe somente na `aprovar` e abra um PR para `main` com a mudança, a validação
executada e os limites conhecidos. Use o backlog existente para requisitos e decisões;
preserve a copy aprovada e os dados comerciais. Não atualize snapshots para esconder regressões.

As skills canônicas ficam em `.agents/skills`. Depois de editá-las, execute
`bun run sync:agent-skills` e `bun run check:agent-skills`; `.claude/skills` é o espelho gerado.

<details>
<summary><strong>Navegação estrutural com Graphify</strong></summary>

Graphify é opcional para executar o app e auxilia a investigação do repositório. A instalação
requer Python 3.11.5–3.14 e `uv`:

```sh
uv tool install "graphifyy[sql]"
graphify extract . --code-only
graphify cluster-only . --no-label
```

Essa indexação de código e SQL é local, sem etapa semântica com modelo. `graphify-out/` é
ignorado pelo Git. Com o grafo disponível, use `graphify query "sua pergunta"` antes de buscas
amplas; após modificar código, execute `graphify update .`. O fluxo completo está no
[AGENTS.md](AGENTS.md).

</details>

### Licenciamento

O repositório ainda não contém um arquivo `LICENSE` com uma licença geral para o código.
Consulte os [avisos de terceiros](_bmad-output/third-party-notices/README.md) para os materiais
e dependências documentados.

<details>
<summary><strong>Referências deste README</strong></summary>

A organização segue as [orientações do GitHub sobre READMEs](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes).
A abertura visual, os atalhos e o início rápido têm como referência o
[Best-README-Template](https://github.com/othneildrew/Best-README-Template); a navegação por
documentação e a clareza das responsabilidades técnicas, o
[Bulletproof React](https://github.com/alan2207/bulletproof-react).
A identidade, a capa e o conteúdo são específicos do Tô Liso.

</details>
