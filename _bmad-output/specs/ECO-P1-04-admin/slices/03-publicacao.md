# 03 — Publicação, pausa e arquivamento

Status: planejada, não executada. Contratos globais e gates: [plano](../README.md).

Contrato: somente owner promove uma versão conferida; aplicação pública e auditoria são atômicas. Pausa/arquivamento retiram conteúdo preservando IDs e referências.

Fronteira: RPCs de publicar/pausar/arquivar, `publishOffer`, `pauseOffer`, `archiveOffer`; comparação de versão pública e editorial; requestId para resultado idempotente. Checklist e resumo de diferenças são privados. Na transação, repetir validação e capacidade e usar relógio do banco. Falha reverte tudo. Ao arquivar, usar status público paused e marcador editorial de arquivamento sem acrescentar enum incompatível.

Entrega revisável: confirmação de publicação, histórico antes/depois, confirmação de pausa, oferta no catálogo anônimo e sua retirada. Rascunho baseia-se na versão pública vigente: se outro operador pausou/desativou o item, publicação obsoleta conflita em vez de recolocá-lo no ar.

Verificação: cada bloqueio comercial isolado, execução negada para editor/consumidor, manipulação direta de status via REST negada, falha entre escrita e evento com rollback, retentativa após resposta perdida, requestId reutilizado com payload diferente, conflito entre publicar/pausar; limites exatos da janela de revisão/expiração e loja/categoria desativada. Conferir vitrine inclusive com owner logado. Refetch/invalidação após mutação; relógio que vence item numa aba aberta; detalhe, busca e favoritos sem fallback para item privado. Medir propagação entre sessões <=60s e não navegar para oferta já inelegível conhecida.

Capturar revisão, erros e histórico; compare-screenshots quando há baseline e screenshot-critique como último gate visual. Delegado: formato legível do diff. Mantêm-se verdes contratos públicos, favoritos/histórico e regras de sete dias. Feedback que muda a fatia: segundo aprovador obrigatório (exigiria papel e fluxo próprios). Não elevar validade nem gerar prova por clique.
