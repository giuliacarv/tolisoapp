# CSV com prévia e erros por linha

Status: PAUSADA pelo gate do método 1 descrito no [plano](../README.md). Iniciar somente depois do registro de aprovação do gate. Vinculada a ECO-P1-04.

## Dependências e contrato

01; contrato persistente de execução especificado para 04.

Adicionar `/admin/importacoes` e detalhe: modelo CSV, upload privado, mapeamento, validação e seleção explícita. Primeiro ciclo aceita UTF-8/BOM, vírgula ou ponto e vírgula, com separador e formato monetário escolhidos explicitamente.

## Fronteira e propriedade

Parser CSV próprio → candidato comum; `previewIntake`/`commitIntake` com arquivo/hash, versão do mapeamento e plano. Limites: 2 MiB e 500 linhas; nunca truncar silenciosamente. Campos do template: nome, loja, ID externo, variante/vendedor quando pertinente, categoria, preços BRL, fonte/destino/link afiliado, imagem, validade e referência de permissão. Rascunho aceita campos comerciais ausentes e lista pendências.

## Superfície revisável

Prévia persistente mostra novos, duplicados, atualizações propostas e inválidos, com número da linha. Confirmar apenas selecionados cria capturas/rascunhos. Modelo baixável e relatório de erros; ainda sem importação grande dentro da requisição.

## Aceite e verificação

Aspas, quebra de linha dentro de célula, cabeçalhos duplicados, decimais BR, arquivo vazio/excessivo, coluna inválida e fórmulas em relatório exportado. Versão envelhecida exige revalidação. Retry não duplica itens confirmados.

Na implementação, executar testes de domínio/serviço e integração proporcionais, TypeScript, lint e build; SQL exige ensaio de RLS/ACL e preservação em banco descartável. Rodar a suíte visual e os gates completos antes do handoff integrado. Não atualizar snapshots para esconder falhas.

Para qualquer UI/captura desta fatia: testar desktop/mobile e extremos 280/1920, teclado, foco, loading, vazio, erro e retry persistente. Guardar baseline/capturas na pasta da feature; executar `compare-screenshots` quando existir referência e executar `screenshot-critique` como **último gate visual** antes do aceite. Gates de screenshot pertencem à implementação, não há screenshot aprovado nesta etapa documental.

## Limites e decisões

Para fatia isolada, confirmar apenas trecho limitado e indicar pendentes; fatia 04 assume processamento automático do restante, removendo execução longa síncrona. Não lançar CSV parcial como suporte automático a 500 confirmações. Arquivo no Storage privado, retenção definida no README.

Preservar regras de publicação e a copy comercial aprovada. Delegados ao implementador: nomes de helpers e divisão interna de componentes, mantendo os contratos do plano. Mudança de capacidade, permissão, identidade ou comportamento comercial volta para a spec. Feedback visual é não bloqueante para decisões reversíveis; não autoriza produção. Evidência de fonte real é obrigatória para ativação remota, sem aprovação por silêncio.

## Evidência

Nenhum teste funcional desta fatia executado no planejamento. Ao implementar, registrar comandos/resultados, limites observados e próxima ação neste arquivo e em `../README.md`; refletir o estado no backlog canônico.

