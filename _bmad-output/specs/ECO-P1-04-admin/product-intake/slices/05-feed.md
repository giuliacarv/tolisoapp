# Primeiro feed oficial

Status: PAUSADA pelo gate do método 1 descrito no [plano](../README.md). Iniciar somente depois do registro de aprovação do gate. Vinculada a ECO-P1-04.

## Dependências e contrato

00 com acesso aprovado, 04 durável.

Awin primeiro candidato. Configurar fonte autorizada e mapeamento, consultar última atualização, baixar amostra, apresentar prévia, escolher itens e importar. Agenda desabilitada até validar execução manual completa.

## Fronteira e propriedade

`readFeed` normaliza no mesmo candidato; download/parser incremental limitado, hash/snapshot, IDs estáveis, moeda, variante/vendedor, direitos/cadência. Só formatos comprovados pelo feed escolhido; não prometer parser universal.

## Superfície revisável

Fixture técnica do formato autorizado em Storage privado; execução real pequena autorizada antes de volumes maiores. `/admin/integracoes` exibe última tentativa, último sucesso, quantidade, teto e próximos passos.

## Aceite e verificação

Feed inalterado não reimporta; feed truncado, comprimido excessivo, schema mudado, zero inesperado, variantes e link afiliado inválido falham explicitamente. Filtro e teto inicial de 1.000 candidatos visíveis; retomada mantém identidade.

Na implementação, executar testes de domínio/serviço e integração proporcionais, TypeScript, lint e build; SQL exige ensaio de RLS/ACL e preservação em banco descartável. Rodar a suíte visual e os gates completos antes do handoff integrado. Não atualizar snapshots para esconder falhas.

Para qualquer UI/captura desta fatia: testar desktop/mobile e extremos 280/1920, teclado, foco, loading, vazio, erro e retry persistente. Guardar baseline/capturas na pasta da feature; executar `compare-screenshots` quando existir referência e executar `screenshot-critique` como **último gate visual** antes do aceite. Gates de screenshot pertencem à implementação, não há screenshot aprovado nesta etapa documental.

## Limites e decisões

Não substituir deep link por URL inventada. Ausência de item só gera proposta de retirada após snapshot completo comprovado; feed falho/parcial nunca remove em massa. Respeitar cache/retenção e evitar horário de pico conforme documentação da fonte.

Preservar regras de publicação e a copy comercial aprovada. Delegados ao implementador: nomes de helpers e divisão interna de componentes, mantendo os contratos do plano. Mudança de capacidade, permissão, identidade ou comportamento comercial volta para a spec. Feedback visual é não bloqueante para decisões reversíveis; não autoriza produção. Evidência de fonte real é obrigatória para ativação remota, sem aprovação por silêncio.

## Evidência

Nenhum teste funcional desta fatia executado no planejamento. Ao implementar, registrar comandos/resultados, limites observados e próxima ação neste arquivo e em `../README.md`; refletir o estado no backlog canônico.

