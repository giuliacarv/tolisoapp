# PROMPT — 19 | Implementar Política de privacidade

Você atua como engenheiro sênior do Tô Liso com responsabilidade editorial. Implemente a copy de `docs/copywriting/pages/19_privacidade/COPY.md` com fidelidade; não invente texto substituto nem altere negócio. Esta tarefa não autoriza deploy, push, merge, migration, acesso a dados reais ou alterações de segurança.

## Contexto e leitura obrigatória

Leia `AGENTS.md`, `CLAUDE.md`, fluxo `_bmad-output/README.md`, os sete arquivos de `docs/brand/`, a matriz `docs/copywriting/01_AUDITORIA_E_MATRIZ_DE_ESTADOS.md` e o QA `04_QA_E_CRITERIOS_DE_ACEITE.md` nesse mesmo diretório. Se governança não estiver instalada, execute primeiro `03_PROMPT_GOVERNANCA_AGENTES.md`. Respeite Graphify e workflow vigente. Revalide o código e o estado real; não assuma que a árvore auditada ou deploy continuam iguais.

**Alvo:** `/privacidade` | **Prioridade:** P1 · existente / revisão limitada  
**Pontos de partida (confirmar caminhos):** src/routes/privacidade.tsx  
**Objetivo:** Clareza e confiança sem promessas absolutas de privacidade.  
**Dependências:** Governança instalada; conferir capacidades na matriz.

## Instruções específicas

- Alterar apenas título/intro/meta e nome comercial quando inequívoco; preservar cláusulas e contatos vigentes.
- Se política contradiz o fluxo técnico, registrar para revisão jurídica e de privacidade; não improvisar política.

Mapeie textos atuais → novos textos → estado/capacidade → componente. Use strings exatas, interpolação validada e regras já existentes; mantenha rotas, tipos, ações, semântica, acessibilidade e segurança. Não force a versão LIVE_READY em demo. Se a dependência não estiver disponível ou a rota nova não tiver aprovação de escopo, não implemente o recurso; registre bloqueio e prepare somente documentação. Não substituir políticas legais nem habilitar flags. Preserve design system e identidade visual vigente.

## Critérios de aceite

- [ ] Nenhuma alteração material de dados, direitos, bases, retenção ou compartilhamento; links preservados.

Exceção de escopo autorizada pela responsável em 06/12/2026: registrar na política a exclusão autogerenciada de conta implementada nesta entrega e sua regra de retenção, conforme `_bmad-output/decisions.md`. Não ampliar as demais cláusulas; manter a nota de revisão jurídica pendente.

Exceção adicional autorizada em 07/12/2026: na cláusula de retenção, substituir somente a afirmação geral sobre registros de acesso pela redação condicional do art. 15 do Marco Civil registrada em `COPY.md`. Não concluir o enquadramento do serviço nem estender o prazo a todos os logs; manter pendente a revisão jurídica.

Execute validações proporcionais conforme scripts vigentes: typecheck, lint, testes, build e visual quando possível; reporte PASS/FAIL/NOT RUN e evidência de estados. Entregue arquivos alterados, diff editorial, gates confirmados, limitações, desvios e rollback. Não altere snapshots para esconder regressões. Não reescreva outras páginas fora desta tarefa.
