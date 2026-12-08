# PROMPT — 14 | Implementar Minha conta

Você atua como engenheiro sênior do Tô Liso com responsabilidade editorial. Implemente a copy de `docs/copywriting/pages/14_minha_conta/COPY.md` com fidelidade; não invente texto substituto nem altere negócio. Esta tarefa não autoriza deploy, push, merge, migration, acesso a dados reais ou alterações de segurança.

## Contexto e leitura obrigatória

Leia `AGENTS.md`, `CLAUDE.md`, fluxo `_bmad-output/README.md`, os sete arquivos de `docs/brand/`, a matriz `docs/copywriting/01_AUDITORIA_E_MATRIZ_DE_ESTADOS.md` e o QA `04_QA_E_CRITERIOS_DE_ACEITE.md` nesse mesmo diretório. Se governança não estiver instalada, execute primeiro `03_PROMPT_GOVERNANCA_AGENTES.md`. Respeite Graphify e workflow vigente. Revalide o código e o estado real; não assuma que a árvore auditada ou deploy continuam iguais.

**Alvo:** `/minha-conta` | **Prioridade:** P1 · existente  
**Pontos de partida (confirmar caminhos):** src/routes/minha-conta.tsx; account services; favoritos/histórico  
**Objetivo:** Organizar perfil e achados sem prometer carteira inexistente.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

## Instruções específicas

- Preserve perfil, importação, limite real de histórico, persistência, sincronização, logout e sessão.
- Atualize labels/toasts mantendo resultado e contagem reais; não mudar segurança ou criar carteira.

Mapeie textos atuais → novos textos → estado/capacidade → componente. Use strings exatas, interpolação validada e regras já existentes; mantenha rotas, tipos, ações, semântica, acessibilidade e segurança. Não force a versão LIVE_READY em demo. Se a dependência não estiver disponível ou a rota nova não tiver aprovação de escopo, não implemente o recurso; registre bloqueio e prepare somente documentação. Não substituir políticas legais nem habilitar flags. Preserve design system e identidade visual vigente.

## Critérios de aceite

- [ ] Importação e remoção respeitam itens válidos; sem saldo inventado, noindex preservado.

Exceção de escopo autorizada pela responsável em 06/12/2026: a ação de exclusão autogerenciada da conta, com confirmação adicional por código enviado ao e-mail cadastrado, pode ser implementada e descrita em `/minha-conta`. Manter a copy informativa limitada ao comportamento efetivamente validado e não alterar as demais superfícies.

Execute validações proporcionais conforme scripts vigentes: typecheck, lint, testes, build e visual quando possível; reporte PASS/FAIL/NOT RUN e evidência de estados. Entregue arquivos alterados, diff editorial, gates confirmados, limitações, desvios e rollback. Não altere snapshots para esconder regressões. Não reescreva outras páginas fora desta tarefa.
