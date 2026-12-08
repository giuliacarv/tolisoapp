# Cadastro assistido por URL

Status: PAUSADA pelo gate do método 1 descrito no [plano](../README.md). Iniciar somente depois do registro de aprovação do gate. Vinculada a ECO-P1-04.

## Dependências e contrato

01; 00 para habilitar consulta de fonte real.

Evoluir `/admin/captura`: colar URL → resolver somente por mecanismo permitido → prévia com procedência/conflitos → completar → editor. Sem dados obtidos, oferecer manual com motivo visível.

## Fronteira e propriedade

Reutilizar `runExtractionPipeline`, classificação de URL e política de segurança. `resolveProduct` só existe para capacidade comprovada; origem, URL canônica, destino e link afiliado permanecem distintos.

## Superfície revisável

Em sandbox, URL suportada com resposta controlada, fonte não suportada e falha recuperável. UI mantém conteúdo após erro e destaca os campos que precisam de confirmação humana.

## Aceite e verificação

Link encurtado, redirect para host proibido/IP privado, DNS/resposta alterados, timeout, 429, dados incompletos, direitos ausentes e tentativa de sobrescrever campo humano. Falha não muda disponibilidade/validade nem cria revisão fictícia.

Na implementação, executar testes de domínio/serviço e integração proporcionais, TypeScript, lint e build; SQL exige ensaio de RLS/ACL e preservação em banco descartável. Rodar a suíte visual e os gates completos antes do handoff integrado. Não atualizar snapshots para esconder falhas.

Para qualquer UI/captura desta fatia: testar desktop/mobile e extremos 280/1920, teclado, foco, loading, vazio, erro e retry persistente. Guardar baseline/capturas na pasta da feature; executar `compare-screenshots` quando existir referência e executar `screenshot-critique` como **último gate visual** antes do aceite. Gates de screenshot pertencem à implementação, não há screenshot aprovado nesta etapa documental.

## Limites e decisões

Nenhuma permissão nova de scraping. HTML colado/bookmarklet já existentes não implicam licença de reprodução. Não contornar bloqueio ou CAPTCHA. IA pode ajudar texto, sem gerar fatos comerciais. Manter limite atual de captura.

Preservar regras de publicação e a copy comercial aprovada. Delegados ao implementador: nomes de helpers e divisão interna de componentes, mantendo os contratos do plano. Mudança de capacidade, permissão, identidade ou comportamento comercial volta para a spec. Feedback visual é não bloqueante para decisões reversíveis; não autoriza produção. Evidência de fonte real é obrigatória para ativação remota, sem aprovação por silêncio.

## Evidência

Nenhum teste funcional desta fatia executado no planejamento. Ao implementar, registrar comandos/resultados, limites observados e próxima ação neste arquivo e em `../README.md`; refletir o estado no backlog canônico.

