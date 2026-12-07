# PROMPT — 09 | Implementar Criar conta

Você atua como engenheiro sênior do Tô Liso com responsabilidade editorial. Implemente a copy de `docs/copywriting/pages/09_criar_conta/COPY.md` com fidelidade; não invente texto substituto nem altere negócio. Esta tarefa não autoriza deploy, push, merge, migration, acesso a dados reais ou alterações de segurança.

## Contexto e leitura obrigatória

Leia `AGENTS.md`, `CLAUDE.md`, fluxo `_bmad-output/README.md`, os sete arquivos de `docs/brand/`, a matriz `docs/copywriting/01_AUDITORIA_E_MATRIZ_DE_ESTADOS.md` e o QA `04_QA_E_CRITERIOS_DE_ACEITE.md` nesse mesmo diretório. Se governança não estiver instalada, execute primeiro `03_PROMPT_GOVERNANCA_AGENTES.md`. Respeite Graphify e workflow vigente. Revalide o código e o estado real; não assuma que a árvore auditada ou deploy continuam iguais.

**Alvo:** `/criar-conta` | **Prioridade:** P1 · existente  
**Pontos de partida (confirmar caminhos):** src/routes/criar-conta.tsx; componentes auth  
**Objetivo:** Dar motivo concreto para criar conta sem alterar autenticação.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

## Instruções específicas

- Mantenha e-mail/senha, schemas, confirmação, redirects, POST e proteção contra envio antes da hidratação. O fluxo Google usa POST, PKCE, callback allowlisted e o mesmo aceite de termos; não gravar credenciais OAuth no repositório. Não mudar autenticação para chave.
- Não anunciar créditos ou anonimato; verificar entrega de e-mail e gate existente, não abrir cadastro por copy.

Mapeie textos atuais → novos textos → estado/capacidade → componente. Use strings exatas, interpolação validada e regras já existentes; mantenha rotas, tipos, ações, semântica, acessibilidade e segurança. Não force a versão LIVE_READY em demo. Se a dependência não estiver disponível ou a rota nova não tiver aprovação de escopo, não implemente o recurso; registre bloqueio e prepare somente documentação. Não substituir políticas legais nem habilitar flags. Preserve design system e identidade visual vigente.

## Critérios de aceite

- [ ] Validação, campos, confirmação, erros e rotas funcionam como antes; dados não expostos.
- [ ] Nenhuma promessa de anonimato ou crédito no fluxo atual.

Execute validações proporcionais conforme scripts vigentes: typecheck, lint, testes, build e visual quando possível; reporte PASS/FAIL/NOT RUN e evidência de estados. Entregue arquivos alterados, diff editorial, gates confirmados, limitações, desvios e rollback. Não altere snapshots para esconder regressões. Não reescreva outras páginas fora desta tarefa.
