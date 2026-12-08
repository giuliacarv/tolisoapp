# Contrato comum e cadastro manual

Status: implementação local do método manual em andamento; fatias 00 e 02–07 só começam após o gate. Vinculada a ECO-P1-04 e ao [plano dos cinco métodos](../README.md). A solicitação atual autoriza avançar esta jornada localmente; operações externas continuam sujeitas aos limites do AGENTS.md.

## Dependências e contrato

Nenhuma fatia de integração. Começa após inventariar o fluxo manual local; nenhuma aprovação de fonte externa substitui a prova de persistência/autorização indicada no gate do plano.

Consolidar e corrigir o método manual existente. Esta é a única implementação liberada antes de liberar as demais entradas. Não desenvolver contratos/infra destinados a CSV, URL, feed ou API nesta fatia. Não substituir o formulário aprovado nem reescrever copy pública.

## Fronteira e propriedade

Evoluir tipos de captura/proveniência e `createManualDraft`/promoção existentes; candidato parcial, identidade de oferta e versão. Garantir hash completo e requestId estável, sem um modelo editorial novo.

## Superfície revisável

Criar rascunho manual em Produtos, editar, salvar, recarregar e repetir cadastro. Mostrar origem e pendências no editor. A fatia só fecha quando todos os seis critérios do gate do README passarem em homologação autorizada; fixtures privadas servem a testes, mas não substituem a comprovação de persistência/administração real.

## Aceite e verificação

Resposta perdida e replay geram um ID; mesma chave/conteúdo diferente conflita; dois requests concorrentes não criam oferta duplicada. Título semelhante só sugere vínculo. Refetch/navegação não apagam edição; negar editor/visitante nas operações reservadas ao owner.

Na implementação, executar testes de domínio/serviço e integração proporcionais, TypeScript, lint e build; SQL exige ensaio de RLS/ACL e preservação em banco descartável. Rodar a suíte visual e os gates completos antes do handoff integrado. Não atualizar snapshots para esconder falhas. Registrar evidência critério a critério em `../verification.md`; manter método 2–5 pausado até todos passarem, sem exceção por build verde ou teste apenas local.

Para qualquer UI/captura desta fatia: testar desktop/mobile e extremos 280/1920, teclado, foco, loading, vazio, erro e retry persistente. Guardar baseline/capturas na pasta da feature; executar `compare-screenshots` quando existir referência e executar `screenshot-critique` como **último gate visual** antes do aceite. Gates de screenshot pertencem à implementação, não há screenshot aprovado nesta etapa documental.

## Limites e decisões

Ensaiar SQL aditivo sobre cópia local com dados existentes e confirmar preservação de IDs/slugs/favoritos. Revalidar banco descartável/RPC. Preço segue o contrato existente, sem migração de unidade implícita. Manual não depende de IA.

Preservar regras de publicação e a copy comercial aprovada. Delegados ao implementador: nomes de helpers e divisão interna de componentes, mantendo os contratos do plano. Mudança de capacidade, permissão, identidade ou comportamento comercial volta para a spec. Feedback visual é não bloqueante para decisões reversíveis; não autoriza produção. Evidência de fonte real é obrigatória para ativação remota, sem aprovação por silêncio.

## Evidência

Validação local em 07/12/2026: replay concorrente com a mesma chave retorna o mesmo rascunho; a mesma chave com payload divergente conflita; dois cadastros consecutivos recebem IDs distintos. Os quatro cenários visuais existentes de Produtos/Ofertas passaram; dois novos casos passaram 2/2 cada: retomar rascunho sem preço após recarga e repetir cadastro após perder a resposta sem criar duplicata. TypeScript, lint, Vitest completo (36 arquivos/229 testes) e build Netlify passaram; evidência ampliada em [`../verification.md`](../../verification.md).

Limite: a consulta agregada remota encontrou um registro ativo `owner`, mas não foi testada uma sessão autenticada desse operador. Também não houve homologação Supabase da jornada de revisar/publicar/pausar/expirar e ler a projeção pública. O gate permanece aberto e as fatias 00 e 02–07 continuam pausadas. Registrar novas evidências por critério aqui e em `../README.md` após a homologação autorizada.

