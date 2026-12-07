# Cadastro manual e proteção das edições — 04/12/2026

Solicitação: tornar o cadastro de produtos em `/admin` utilizável, com liberdade para criar outro caminho de entrada. Vinculado a ECO-P1-04 e REQ-ADM-01/06. Implementação local na branch existente `codex/fix-password-recovery`, preservando a árvore anterior.

## Decisão

Oferecer uma entrada manual curta em Produtos e Ofertas: nome obrigatório; loja, categoria, preço e URL opcionais. Salvar cria um rascunho privado e abre o editor existente. Sem depender de scraping ou IA, sem inferir disponibilidade, direitos, validade ou autorização de publicação. O link informado preenche origem e destino direto, ambos editáveis e sujeitos à conferência comercial existente.

Uma tentativa com resultado de rede incerto conserva conteúdo e chave de idempotência. Depois de uma criação confirmada, falha na navegação retoma o mesmo ID. Reabrir o formulário inicia outro cadastro. O preço aceita vírgula decimal. O catálogo público e os produtos simbólicos permanecem intactos.

## Defeitos encontrados

- O editor sincronizava todos os campos a cada mudança da referência de `draft.payload`, inclusive durante edição. O refetch por foco podia apagar dados locais.
- Salvar, conferir, publicar e enriquecer não capturavam exceções de transporte; a interface podia permanecer ocupada.
- A versão de salvamento vinha do snapshot da rota, que podia avançar enquanto o formulário ainda continha edições sobre uma versão anterior.
- Apenas sair da página pelo navegador tinha proteção; links internos podiam abandonar o formulário.
- A entrada manual de Ofertas ignorava resultados de erro retornados pelo servidor.
- Falha de leitura após uma escrita confirmada podia desmontar o editor ou reaplicar uma versão anterior. Falhas transitórias agora retêm o snapshot com aviso e retry; negativas de autorização continuam fechando o workspace. A resposta de salvamento confirmada não é rebaixada por falha posterior de leitura.

## Aceite

- Criar manualmente, editar, salvar e recarregar mantém os dados.
- Dois cadastros consecutivos geram IDs distintos.
- Falha de transporte conserva formulário e permite tentar novamente.
- Uma atualização concorrente não substitui edições locais; salvar usa a versão de origem e apresenta conflito.
- Navegação interna pede confirmação quando houver alterações; recarregar após conflito também exige descarte explícito.
- Desktop e mobile sem overflow; publicação mantém revisão humana e autorização.

## Limites

Validação em sandbox temporário; não prova ativação remota. Nenhuma migration, promoção de operador, escrita comercial, commit, push ou deploy está incluída. Textos novos são instruções operacionais internas, sem substituição de copy comercial pública. Evidências dos comandos serão registradas em `verification.md`.
