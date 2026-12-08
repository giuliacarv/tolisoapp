# Primeira integração oficial por API

Status: PAUSADA pelo gate do método 1 descrito no [plano](../README.md). Iniciar somente depois do registro de aprovação do gate. Vinculada a ECO-P1-04.

## Dependências e contrato

00 com API de produto comprovada, 04; reusar normalização de 05 quando aplicável.

No painel, testar integração, consultar ID/URL e buscar somente quando a API realmente oferecer busca; selecionar resultados e confirmar em rascunho. Mostrar quais capacidades estão disponíveis.

## Fronteira e propriedade

Conector autenticado server-side; `resolveProduct`/`searchProducts` ou leitura API de catálogo com cursor, normalização compartilhada e quotas. Awin Product API é candidata, acesso Brasil/anunciante ainda não comprovado. Mercado Livre Developers não equivale a API afiliada.

## Superfície revisável

Requisição real de dados de produto autorizada, sem publicar, registrada com resultado sanitizado e fixture do contrato. Se só houver download JSONL via API, reutilizar transporte/parser do feed e indicar essa capacidade sem fingir busca.

## Aceite e verificação

Paginação repetida/infinita, cursor vencido, timeout, credencial revogada, 429, schema incompleto, moeda divergente e token renovado. Expiração de OAuth usa fluxo oficial apenas quando necessário, com estado/CSRF e segredo só no servidor.

Na implementação, executar testes de domínio/serviço e integração proporcionais, TypeScript, lint e build; SQL exige ensaio de RLS/ACL e preservação em banco descartável. Rodar a suíte visual e os gates completos antes do handoff integrado. Não atualizar snapshots para esconder falhas.

Para qualquer UI/captura desta fatia: testar desktop/mobile e extremos 280/1920, teclado, foco, loading, vazio, erro e retry persistente. Guardar baseline/capturas na pasta da feature; executar `compare-screenshots` quando existir referência e executar `screenshot-critique` como **último gate visual** antes do aceite. Gates de screenshot pertencem à implementação, não há screenshot aprovado nesta etapa documental.

## Limites e decisões

Se os dois candidatos não fornecerem API elegível, fatia permanece bloqueada externamente com alternativa documentada; nunca declarar os cinco métodos concluídos com um botão sem integração. Acesso/custo real manda no conector. Não implementar API genérica de relatórios como cadastro.

Preservar regras de publicação e a copy comercial aprovada. Delegados ao implementador: nomes de helpers e divisão interna de componentes, mantendo os contratos do plano. Mudança de capacidade, permissão, identidade ou comportamento comercial volta para a spec. Feedback visual é não bloqueante para decisões reversíveis; não autoriza produção. Evidência de fonte real é obrigatória para ativação remota, sem aprovação por silêncio.

## Evidência

Nenhum teste funcional desta fatia executado no planejamento. Ao implementar, registrar comandos/resultados, limites observados e próxima ação neste arquivo e em `../README.md`; refletir o estado no backlog canônico.

