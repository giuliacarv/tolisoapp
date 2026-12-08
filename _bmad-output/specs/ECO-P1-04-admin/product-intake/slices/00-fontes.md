# Fontes e prova de acesso

Status: PAUSADA pelo gate do método 1 descrito no [plano](../README.md). Iniciar somente depois do registro de aprovação do gate. Vinculada a ECO-P1-04.

## Dependências e contrato

Nenhuma; antecedentes do painel são lidos, sem reimplementar.

Ficha de fonte/capacidade em `/admin/integracoes`; teste de uma amostra por fonte, sem publicar. Priorizar Awin e Mercado Livre; substituir candidato apenas com motivo documentado de acesso/uso incompatível.

## Fronteira e propriedade

`testSourceConnection` e registro de capacidades, domínio aprovado, direitos, cache/cadência e segredo referenciado. Conector retorna `ok`, `unauthorized`, `forbidden`, `rate_limited`, `not_found`, `unavailable` ou `unsupported`, sem converter todos em null.

## Superfície revisável

Spike local com resposta controlada e relatório de acesso. Quando houver acesso autorizado, amostra real de um produto/feed e evidência sanitizada. Escolher endpoint/API de produto apenas após essa prova; para Awin, distinguir Publisher API de relatórios de Product API/feeds.

## Aceite e verificação

Rede aprovada sem anunciante; anunciante sem feed; token revogado; canal não autorizado; capacidades diferentes por fonte. Resultado por capacidade é aprovado/reprovado com motivo. Inacessibilidade não bloqueia os ramos locais manual/CSV.

Na implementação, executar testes de domínio/serviço e integração proporcionais, TypeScript, lint e build; SQL exige ensaio de RLS/ACL e preservação em banco descartável. Rodar a suíte visual e os gates completos antes do handoff integrado. Não atualizar snapshots para esconder falhas.

Para qualquer UI/captura desta fatia: testar desktop/mobile e extremos 280/1920, teclado, foco, loading, vazio, erro e retry persistente. Guardar baseline/capturas na pasta da feature; executar `compare-screenshots` quando existir referência e executar `screenshot-critique` como **último gate visual** antes do aceite. Gates de screenshot pertencem à implementação, não há screenshot aprovado nesta etapa documental.

## Limites e decisões

Persistência administrativa real, identidade owner, ACL/RLS e Storage precisam de ambiente autorizado. Registrar ensaio necessário, sem aplicar SQL agora. Não criar conta, aceitar termos ou enviar mensagens ao parceiro. Fonte de dados de produto deve ter permissão compatível com vitrine afiliada.

Preservar regras de publicação e a copy comercial aprovada. Delegados ao implementador: nomes de helpers e divisão interna de componentes, mantendo os contratos do plano. Mudança de capacidade, permissão, identidade ou comportamento comercial volta para a spec. Feedback visual é não bloqueante para decisões reversíveis; não autoriza produção. Evidência de fonte real é obrigatória para ativação remota, sem aprovação por silêncio.

## Evidência

Em 07/12/2026 foi adicionada uma superfície preparatória em `/admin/configuracoes?secao=fontes`: owner pode registrar fichas para Awin e Mercado Livre, documentar capacidades e referências HTTPS seguras, e salvar pelo contrato de configurações existente. O status de conexão continua `Não testada`; inclusão de referência não aprova capacidade nem chama serviço externo. Referências são removidas da exportação sanitizada, e a camada de servidor não aceita status de conexão alterado pelo cliente.

Verificações locais: `bunx tsc --noEmit` passou; `bunx vitest run tests/unit/admin-source-registry-settings.test.ts tests/unit/admin-source-registry-operations.test.ts tests/unit/admin-settings.test.ts` passou (19 testes); `bun run lint` e `bun run build` passaram; Playwright da ficha de fonte passou em desktop/mobile (2/2); prova visual de overflow em 280/1920 px passou (2/2); screenshot critique independente não encontrou defeitos concretos nos estados capturados. As capturas são estáticas e não verificam interação nem persistência remota.

Estado da fatia permanece **PAUSADA/PARCIAL**: não há conector, credencial, chamada externa, autorização de parceiro ou teste real de conexão. O gate do método manual e a homologação Supabase continuam pendentes; portanto, o registro é apenas preparatório. Registrar a futura prova real e a aprovação do gate neste arquivo, em `../README.md`, `../../verification.md` e no backlog canônico antes de habilitar qualquer fonte.

