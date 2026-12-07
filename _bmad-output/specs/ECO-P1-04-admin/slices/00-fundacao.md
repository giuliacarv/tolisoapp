# 00 — Autorização e persistência editorial

Status: planejada, não executada. Contratos globais e gates: [plano](../README.md).

Contrato: somente operadores explicitamente provisionados acessam dados editoriais; editor não publica. Sessão continua no fluxo existente.

Fronteira: `getAdminContext`, `requireCatalogCapability`, estrutura privada de operadores/rascunhos/evidências/eventos e versões de entidades públicas. Definir SQL aditivo local e RPCs mínimas com grants explícitos. Proibir promoção pelo perfil/metadados e mutações diretas da projeção pública. Identidade obtida de sessão validada; não receber actor_id confiável do formulário.

Entrega revisável: diagrama/tabela de permissões, diff SQL e probe automatizado em banco isolado com anônimo, consumidor, editor, owner e owner revogado. O primeiro owner remoto não é criado por esta fatia. Preparar como provisionar/revogar por ID confirmado, sem publicar dados pessoais no repositório.

Verificação: negar leitura privada e escrita pública via REST/RPC a anônimo/consumidor; editor salva mas não publica; autopromoção negada; revogação imediata na próxima operação; auditoria não editável. Ensaiar evolução preservando IDs, favoritos e histórico. Reproduzir/verificar os grants mínimos de ECO-P1-03; não depender somente de RLS para TRUNCATE. Testar CSRF/origem e funções SECURITY DEFINER com JWT real no ambiente isolado, além do teste SQL transacional. Só avançar quando acesso concedido e acesso negado estiverem comprovados.

Delegado: organização interna de helpers. Não delegado: alterar papéis/permissões ou reduzir controles. Mantêm-se verdes contratos públicos e Auth. Feedback que muda a fatia: necessidade real de vários aprovadores ou segregação adicional, hoje fora do escopo.
