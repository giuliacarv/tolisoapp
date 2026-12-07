# 08 — Integrações LLM

## Objetivo

Dar à pessoa operadora uma página administrativa para consultar e preparar os provedores de modelos que o serviço atual já reconhece, sem sugerir que disponibilidade, preços ou limites externos estejam validados.

## Escopo

- Rota protegida /admin/ia, ligada à navegação da Central de Operações.
- Estado de ativação e seleção do servidor, variáveis esperadas, modelo identificado e links para documentação do provedor.
- Opções locais, com faixa gratuita, pagas e endpoint compatível; planos e custos dependem dos termos atuais do fornecedor.
- Configurar, substituir e remover chaves e endpoints nos cartões de provedores, por ações POST restritas a owner; segredos são criptografados em repouso e não retornam em snapshots/erros.
- Modelo opcional e seleção de provedor ativo no workspace; credenciais do painel têm precedência sobre variáveis de ambiente para o mesmo provedor.
- Testes explícitos de provedores configurados via POST, restritos a owner, IA habilitada e orçamento local, com aviso de consumo de cota/cobrança.
- Sugestões de IA continuam sujeitas à revisão humana e não alteram preço, estoque ou validade.

## Aceite

- A rota só é renderizada após a autorização do layout administrativo.
- Sem configuração, a tela mostra o estado vazio e mantém o teste desabilitado.
- A presença de uma variável aparece como configuração detectada, não como prova de conexão ou cota.
- Ações de salvar/remover credencial, seleção/ativação e teste exigem owner na camada server-side; chaves e endpoints só trafegam no POST explícito de configuração e nunca são devolvidos em GET/snapshot/respostas de erro.
- Segredos salvos no workspace ficam criptografados com chave server-side; em sandbox local, a chave de criptografia local é isolada do arquivo de estado.
- Endpoint personalizado aceita HTTPS público validado; HTTP local é permitido apenas no adaptador local Ollama/LM Studio. A URL não aparece nos dados de saída enviados ao navegador.
- Valores de chave e URLs de endpoint customizado não aparecem no snapshot enviado ao navegador.
- Endpoint customizado é descrito como custo variável; o catálogo comunitário serve para descoberta, com validação nos documentos oficiais.
- A lista de provedores corresponde aos adaptadores atuais. Outros itens do repositório de referência exigem implementação própria.
- O teste só é acionável por owner na interface e segue protegido por autorização server-side.
- Um salvamento/teste confirmado permanece como sucesso quando a recarga do snapshot falha; o layout mantém os dados anteriores e oferece retry.
- Respostas de erro dos provedores não repassam corpo bruto, chave ou URL de endpoint ao navegador.
- Registros antigos de falha também são sanitizados antes de compor o snapshot administrativo.
- Configuração detectada sem provedor ativo tem estado próprio, distinto de ausência de configuração.
- O rótulo de falha identifica se veio de teste manual ou enriquecimento do app.
- Desktop e celular carregam sem overflow horizontal; navegação por teclado mantém rótulos e estados acessíveis.

## Fora de escopo

- Integração nova por provedor; alteração de conta/hospedagem, credencial Supabase, migration ou deploy.
- Catálogo sincronizado de modelos, confirmação de preços/quotas por fornecedor e garantia de faixa gratuita.
- Ativação ou chamada real de um provedor durante validação automatizada.
