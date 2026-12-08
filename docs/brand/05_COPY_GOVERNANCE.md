# 05 — Governança de copy | Política obrigatória para agentes

## 1. Precedência e fronteiras

- `AGENTS.md` governa arquitetura, segurança, Git, infraestrutura e workflow; `_bmad-output/README.md` e suas referências governam requisitos/status/backlog. `CLAUDE.md` continua adaptador de AGENTS.
- `docs/brand/01–07` governam identidade editorial. `docs/copywriting/pages/*/COPY.md` conserva textos e variantes aprovados por superfície. A decisão operacional de 04/12/2026 abaixo prevalece sobre variantes antigas de estado conflitantes. `PROMPT.md` é instrução de execução, não nova fonte de requisitos.
- Não resolver divergências entre documentação legada e estado implementado por alteração de negócio, autenticação, crédito, banco ou contrato. Registrar no fluxo canônico.
- Um texto comercial aprovado é protegido. Corrigir ortografia ou ajustar layout sem alteração de sentido é permitido apenas quando necessário e registrado; toda mudança semântica, headline, CTA, promessa, tom ou nomenclatura exige aprovação explícita. Não interpretar refatoração como licença para reescrever.

## 2. Regras proibitivas

Não trocar voz de marca por linguagem de documentação; não inventar funcionalidades, prova social, descontos, disponibilidade, taxa de conversão, parcerias, contador, urgência ou número de membros; não anunciar códigos ou resgates inacessíveis; não suprimir aviso essencial; não usar mock como prova real; não mudar regras de negócio para viabilizar copy; não abrir cadastros ou pagamentos, criar políticas jurídicas, fazer deploy/push/merge ou alterar dados reais sem autorização específica.

## 3. Gate de capacidades

Validar catálogo comercial e dados publicados separadamente; checagem humana e data; código de cupom acessível; créditos transacionais e regras aprovadas; canal social ativo e URL oficial; afiliados autorizados e disclosure; suporte efetivo; autenticação vigente e confirmação de e-mail. `hasLiveCatalog()` indica configuração de fonte, não prova de todos esses recursos. Por decisão da responsável em 04/12/2026, o conjunto simbólico de produtos já existente pode aparecer na vitrine pública sem rótulo de demonstração ou aviso de ausência; ele não prova preço, disponibilidade, parceria ou condição comercial. Erro e loading permanecem estados distintos. Cupons e créditos simbólicos ficam fora da superfície pública. Bloquear promessa e ação quando faltar evidência, mantendo somente o fallback visual aprovado.

## 4. Implementação segura

Preferir módulo editorial tipado (ex.: `src/content/copy/` se encaixar na arquitetura). Inventariar strings existentes e testes. Mapear IDs/rotas/estados estáveis; reutilizar business rules para valores, serviços para capacidades; não duplicar regra de domínio em copy. Não criar arquitetura paralela se já houver centralização. Manter interpolação segura, idioma pt-BR, sem renderização HTML não sanitizada, sem dados secretos. Não editar páginas de temas alternativos para simular migração da home ativa. Resolver metadados compartilhados sem quebrar canonical, sitemap, noindex ou SSR.

## 5. Workflow obrigatório

1. Ler políticas do repositório; Graphify conforme regra vigente, verificar status/branch, ler estado e backlog.
2. Ler os sete documentos de marca, mapa e copy/prompt da superfície.
3. Inventariar strings, rotas, estados, gates e divergências; produzir plano de diff pequeno e rastreável.
4. Aplicar somente texto aprovado e necessário. Preservar semântica e testes existentes. Novas páginas dependem de capacidade e aprovação de escopo.
5. Testar fallback visual público, catálogo comercial com dados, erro e loading quando aplicável, além de mobile/desktop, teclado, links, metas, CTA e dados. Não exigir rótulo ou estado público DEMO/LIVE_EMPTY.
6. Registrar resultado, desvios com justificativa, fontes e testes. Não mascarar regressões atualizando snapshots indiscriminadamente.

## 6. Proteção durável

Propor testes de contrato para strings críticas (assinatura, hero, ausência de promessas em estados fechados e ausência de rótulos de demonstração/ausência na vitrine pública), sem tornar todo texto impraticável de evoluir. Revisar diff editorial em PR separado ou seção dedicada. Em manutenção, comparar alterações de copy com este dossiê; nenhuma IA deve reescrever headline ou manifesto por iniciativa própria. Se possível, criar checagem de nomes legados públicos com allowlist explícita para migrações, histórico, entidades jurídicas e arquivos internos.

## 7. Registro de decisão

Para mudança futura: ID, data, responsável, motivo, texto anterior, texto novo, superfícies/estados, hipótese, evidência, aprovação e rollback. Atualizar o arquivo canônico e referência ao experimento. Sem aprovação, não promover variante ao controle.

## 8. Critérios de aceite globais

Todos os textos visíveis, meta tags e mensagens correspondem ao estado real; nenhum link falso; nenhuma promessa não comprovada; nenhum preço fictício parece ativo; valores de crédito não hardcoded; nenhum fluxo de conta alterado pela copy; foco e acessibilidade preservados; build e testes reportados; nenhum deploy não autorizado; marca não regride após nova sessão de agente.
