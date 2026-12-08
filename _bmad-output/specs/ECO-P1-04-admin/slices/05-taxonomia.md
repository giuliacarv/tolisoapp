# 05 — Lojas, categorias e fontes

Status: planejada, não executada. Contratos globais e gates: [plano](../README.md).

Contrato: novos cadastros funcionam em admin e vitrine sem enfraquecer a validação comercial; loja cadastrada não representa parceria aprovada.

Fronteira: serviços tipados de lojas/categorias/fontes e políticas de domínio por loja. Substituir enums de IDs do manifesto e live schemas por referências carregadas e validadas. Uma única política de domínios para domínio oficial, destino e rastreadores aprovados; aplicação em manifesto, CLI, servidor, schemas de leitura, mapeadores e testes na mesma fatia. Não aceitar qualquer host por cadastrar um nome.

Entrega revisável: `/admin/lojas`, `/admin/categorias`, `/admin/fontes`. Cadastrar/editar identidade, ícones existentes e situação. Antes de desativar, mostrar quantos produtos/cupons sairão da vitrine e pedir confirmação. Bloquear hard delete de referências. Fonte começa candidata/condicional; aprovação requer evidência com escopo e data, não somente trocar um select.

Verificação: nova loja/categoria percorre rascunho→publicação→filtros→detalhe; equivalência das lojas existentes; domínio semelhante malicioso, subdomínio não autorizado e URL rastreada fora do programa negados; fonte suspensa impede novas publicações e torna as existentes inelegíveis via operação transacional e leitura pública. Revogação da fonte deve falhar fechada mesmo se uma rotina de pausa não rodar; adaptar predicado público de elegibilidade sem publicar evidências privadas. Operadores sem capacidade não ativam fonte. Checar impacto e preservação de URLs/IDs.

Capturar cadastro, bloqueio e desativação; compare-screenshots e screenshot-critique como último gate visual. Delegado: arranjo visual das fichas. Mantêm-se verdes validação do manifesto e todas as rotas de filtro. Feedback que muda a fatia: programa real exige domínio rastreado distinto, a modelar explicitamente antes de liberar.
