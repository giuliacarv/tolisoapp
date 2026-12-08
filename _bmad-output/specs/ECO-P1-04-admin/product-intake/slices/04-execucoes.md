# Execução durável de importações

Status: PAUSADA pelo gate do método 1 descrito no [plano](../README.md). Iniciar somente depois do registro de aprovação do gate. Vinculada a ECO-P1-04.

## Dependências e contrato

03 (prévia/commit), 01 (identidade e persistência).

Mover processamento de lote para worker persistente, mantendo preview/commit e leitura do relatório no painel. Fechar aba não interrompe o trabalho; progresso deriva dos registros.

## Fronteira e propriedade

Lease/heartbeat, checkpoint/cursor e escrita atômica por item no repositório/RPC. 25 itens por trecho, uma execução ativa por fonte; retry com backoff e nextAttemptAt. Idempotência cobre redelivery da plataforma. Nunca ampliar a captura síncrona existente para feed.

## Superfície revisável

Harness CLI/teste chama executor com relógio/rede controlados; detalhe `/admin/importacoes/$id` mantém status após reload. Spike Netlify Background Function + disparador de pendências em conta/ambiente autorizado, sem deploy nesta etapa de planejamento.

## Aceite e verificação

Matar processo após escrever item e antes de responder; retomar por novo worker sem duplicar; corrida de leases; lease expirado; cancelamento entre lotes; reexecução; 401/403 interrompem fonte, 429 respeita Retry-After. Revogação do operador invalida novos passos conforme política de papel.

Na implementação, executar testes de domínio/serviço e integração proporcionais, TypeScript, lint e build; SQL exige ensaio de RLS/ACL e preservação em banco descartável. Rodar a suíte visual e os gates completos antes do handoff integrado. Não atualizar snapshots para esconder falhas.

Para qualquer UI/captura desta fatia: testar desktop/mobile e extremos 280/1920, teclado, foco, loading, vazio, erro e retry persistente. Guardar baseline/capturas na pasta da feature; executar `compare-screenshots` quando existir referência e executar `screenshot-critique` como **último gate visual** antes do aceite. Gates de screenshot pertencem à implementação, não há screenshot aprovado nesta etapa documental.

## Limites e decisões

Pausar fonte bloqueia novos jobs; cancelar job mantém itens já gravados. Validar plano Netlify, custo, invocação interna autenticada e filas atrasadas antes de agendar. Nenhum secret de usuário em agenda. Jobs sem lease válido não escrevem.

Preservar regras de publicação e a copy comercial aprovada. Delegados ao implementador: nomes de helpers e divisão interna de componentes, mantendo os contratos do plano. Mudança de capacidade, permissão, identidade ou comportamento comercial volta para a spec. Feedback visual é não bloqueante para decisões reversíveis; não autoriza produção. Evidência de fonte real é obrigatória para ativação remota, sem aprovação por silêncio.

## Evidência

Nenhum teste funcional desta fatia executado no planejamento. Ao implementar, registrar comandos/resultados, limites observados e próxima ação neste arquivo e em `../README.md`; refletir o estado no backlog canônico.

