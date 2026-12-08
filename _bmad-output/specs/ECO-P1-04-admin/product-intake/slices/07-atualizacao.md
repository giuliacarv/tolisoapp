# Atualização e homologação conjunta

Status: PAUSADA pelo gate do método 1 descrito no [plano](../README.md). Iniciar somente depois do registro de aprovação do gate e da conclusão das entradas 02–06. Vinculada a ECO-P1-04.

## Dependências e contrato

02, 03, 04, 05 e 06.

Histórico de execução, proposta de atualização com diferenças, pausa/retomada de fonte e revisão comum. Homologar os cinco caminhos até a leitura pública usando dados comerciais autorizados.

## Fronteira e propriedade

Atualização usa versão esperada e referência ao candidato; mantém humanLocked e revisão vinculada ao conteúdo. Agenda usa cadência registrada da fonte, sem renovação artificial de validade. Publicação continua no serviço/RPC existente.

## Superfície revisável

Por método: importar/cadastrar, reabrir, completar, revisar, publicar individualmente, conferir link/vitrine anônima e pausar/expirar. Para feed/API, demonstrar atualização proposta após uma segunda consulta.

## Aceite e verificação

Conflito entre edição e sync; revisão vencida; zero legítimo versus falha; retirada em snapshot completo; duplicação entre manual/CSV/feed/API; cancelamento e retry parcial; isolamento usuário/editor/owner/worker; nenhum segredo em HTML/logs/exportação.

Na implementação, executar testes de domínio/serviço e integração proporcionais, TypeScript, lint e build; SQL exige ensaio de RLS/ACL e preservação em banco descartável. Rodar a suíte visual e os gates completos antes do handoff integrado. Não atualizar snapshots para esconder falhas.

Para qualquer UI/captura desta fatia: testar desktop/mobile e extremos 280/1920, teclado, foco, loading, vazio, erro e retry persistente. Guardar baseline/capturas na pasta da feature; executar `compare-screenshots` quando existir referência e executar `screenshot-critique` como **último gate visual** antes do aceite. Gates de screenshot pertencem à implementação, não há screenshot aprovado nesta etapa documental.

## Limites e decisões

Medir duração/volume/chamadas e definir cadência sem exceder quotas. Validar restauração/rollback, RLS/ACL e retenção. Nenhum dado comercial falso remoto. Todos os gates obrigatórios e evidência por método; aprovação de fonte/migration/deploy continua separada de planejamento.

Preservar regras de publicação e a copy comercial aprovada. Delegados ao implementador: nomes de helpers e divisão interna de componentes, mantendo os contratos do plano. Mudança de capacidade, permissão, identidade ou comportamento comercial volta para a spec. Feedback visual é não bloqueante para decisões reversíveis; não autoriza produção. Evidência de fonte real é obrigatória para ativação remota, sem aprovação por silêncio.

## Evidência

Nenhum teste funcional desta fatia executado no planejamento. Ao implementar, registrar comandos/resultados, limites observados e próxima ação neste arquivo e em `../README.md`; refletir o estado no backlog canônico.

