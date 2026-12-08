# 07 — Homologação e entrega

Status: planejada, não executada. Contratos globais e gates: [plano](../README.md).

Contrato: a responsável consegue operar a jornada completa e os consumidores recebem somente conteúdo elegível, com evidência de cada fronteira.

Fronteira: UI→servidor→RPC/RLS→catálogo público. Ambientes: isolado para fixtures identificadas; remoto somente com autorização de dados e infraestrutura corretas. Sem copiar credenciais pessoais de outro checkout.

Entrega revisável: guia operacional, matriz de testes e capturas arquivadas nesta spec; roteiro cadastrar→salvar→reabrir→conferir→prévia→publicar→editar rascunho mantendo publicado→republicar→pausar→arquivar. Incluir erro de rede, sessão expirada, conflito entre abas e recuperação. Fixar política de retenção para eventos/evidências e acesso a essas provas antes de ativação remota; não inventar prazo jurídico. Revisar backup e ensaiar restauração em ambiente descartável; rollback do aplicativo não pode remover tabelas ou evidências produzidas pelo painel.

Verificação: todos os gates do README, REST/RPC com identidades distintas e relógio controlado; dados privados ausentes da vitrine/HTML/cache; contraste/teclado/labels, mobile e navegadores suportados; ausência de logs sensíveis. Testar limite entre verificação válida e vencida, source revogada, cache antigo e pausa concorrente. Catalog:check vivo apenas com configuração e oferta real autorizadas. Estado vazio real é aceite válido de infraestrutura, não prova da jornada comercial.

Capturar fluxo completo em 1440 e 390px, checar extremos 280 e 1920; compare-screenshots com Solaris/baselines e screenshot-critique como último gate visual. Registrar checks executados, falhas e pendências no backlog/estado atual. Não atualizar snapshot para esconder erro.

Delegado: organização do guia e probes. Mantêm-se verdes todas as jornadas existentes. Feedback que muda a fatia: falha reproduzível muda slice proprietário antes de ampliar implementação. Ativação depende de owner identificado, fonte/imagens autorizadas, grants/migrations aprovados e uso da equipe Netlify autorizada `giuliajcarva`; o site `toliso-economizai` tem deploy `ready`, mas branch/commit de origem ainda não foram comprovados. Este planejamento não autoriza publicação nem mudanças remotas.
