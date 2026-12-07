# PROMPT — 31 | Implementar Callback de autenticação

Você atua como engenheiro sênior do Tô Liso com responsabilidade editorial. Implemente a copy de `docs/copywriting/pages/31_auth_callback/COPY.md` com fidelidade; não invente texto substituto nem altere negócio. Esta tarefa não autoriza deploy, push, merge, migration, acesso a dados reais ou alterações de segurança.

## Contexto e leitura obrigatória

Leia `AGENTS.md`, `CLAUDE.md`, fluxo `_bmad-output/README.md`, os sete arquivos de `docs/brand/`, a matriz `docs/copywriting/01_AUDITORIA_E_MATRIZ_DE_ESTADOS.md` e o QA `04_QA_E_CRITERIOS_DE_ACEITE.md` nesse mesmo diretório. Se governança não estiver instalada, execute primeiro `03_PROMPT_GOVERNANCA_AGENTES.md`. Respeite Graphify e workflow vigente. Revalide o código e o estado real; não assuma que a árvore auditada ou deploy continuam iguais.

**Alvo:** `/auth/callback (confirmar rota gerada)` | **Prioridade:** P0 · interna  
**Pontos de partida (confirmar caminhos):** src/routes/auth.callback.tsx; auth services  
**Objetivo:** Manter autenticação segura com mensagens de retorno estritamente funcionais.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

## Instruções específicas

- Preserve os callbacks de confirmação, recuperação e troca de e-mail. O fluxo Google autorizado troca o código PKCE no servidor, valida o destino interno e não repassa código, segredo ou erro do provedor.
- Não criar UI desnecessária.

Mapeie textos atuais → novos textos → estado/capacidade → componente. Use strings exatas, interpolação validada e regras já existentes; mantenha rotas, tipos, ações, semântica, acessibilidade e segurança. Não force a versão LIVE_READY em demo. Se a dependência não estiver disponível ou a rota nova não tiver aprovação de escopo, não implemente o recurso; registre bloqueio e prepare somente documentação. Não substituir políticas legais nem habilitar flags. Preserve design system e identidade visual vigente.

## Critérios de aceite

- [ ] Callback intacto; nenhum dado sensível exposto; se não há copy, registrar sem alteração.

Execute validações proporcionais conforme scripts vigentes: typecheck, lint, testes, build e visual quando possível; reporte PASS/FAIL/NOT RUN e evidência de estados. Entregue arquivos alterados, diff editorial, gates confirmados, limitações, desvios e rollback. Não altere snapshots para esconder regressões. Não reescreva outras páginas fora desta tarefa.
