# QA editorial e técnico | Definition of Done

## Antes de implementar

- [ ] Branch/worktree e mudanças preexistentes identificadas; AGENTS, CLAUDE, README e fluxo canônico lidos.
- [ ] Sete arquivos brand presentes e blocos de governança sem duplicata; links resolvidos.
- [ ] Matriz de capacidades revalidada, diferença entre código e deploy registrada.
- [ ] Cada rota/componente tem COPY e PROMPT, sem criar rota nova fora de escopo.

## Teste por estado

| Caso | Esperado |
|---|---|
| Fallback simbólico de produtos | Na ausência de backend ou após consulta bem-sucedida sem produtos, somente o conjunto de produtos simbólicos já existente pode preencher a vitrine pública; sem rótulo DEMO/LIVE_EMPTY, aviso de pré-lançamento ou ausência. Não criar/alterar registro, preço, desconto, data, loja ou URL. Esses itens não comprovam preço, disponibilidade, parceria ou condição comercial real |
| Catálogo vazio após filtros | Estrutura e busca preservadas; grade, mensagem e contagem sem resultados ocultas; sem DEMO, LIVE_EMPTY ou aviso de ausência |
| Catálogo real | Dados do backend com referência válida, loja, data e condições; CTA correto. Não misturar o fallback simbólico com registros reais quando a fonte está ativa e fornece itens |
| Lista de cupons sem itens elegíveis | Não renderizar cupons simbólicos, grade vazia, mensagem de ausência ou contagem; manter busca/filtros e atalhos reais às lojas. Loading e erro permanecem distintos |
| LOADING | Skeleton e status acessível; sem estado vazio prematuro |
| ERROR | Retry e erro; não substitui silenciosamente por dados simbólicos |
| Cupom sem código | Não aparece botão copiar/resgatar; condições e link se disponíveis |
| Cupom expirado | Rótulo e CTA desativado de resgate; não renovar data |
| Créditos não ativos | Sem saldo simulado ou CTA de resgate; funcionalidade indisponível não aparece como benefício ativo |
| Canal inativo | Sem link fictício ou convite que não funciona |
| Conta/sessão | E-mail/senha e callbacks existentes preservados; Google só com provedor configurado, PKCE, aceite de termos e destino interno; sem segredos expostos |
| Afiliado | Divulgação correta, sem afirmar que busca pública rende comissão |
| Suporte indisponível | Nenhum formulário ou link sugere atendimento que não está ativo |

## Copy e dados

- [ ] Exatamente 12 dobras canônicas documentadas; em lançamento completo, ordem e texto respeitados; fallback simbólico usa exclusivamente produtos existentes, sem aviso DEMO/LIVE_EMPTY/pré-lançamento/ausência; sem resultados após filtros mantém estrutura e busca e oculta grade, mensagem e contagem; blocos transacionais indisponíveis ficam ocultos.
- [ ] Headline/CTA aprovados preservados; alterações semânticas explicitamente autorizadas.
- [ ] Não criar ou alterar produtos simbólicos, nem inventar preço, economia, volume, parceria, depoimento, validade, status, escassez, ranking ou funcionalidade. Não converter registros simbólicos em alegações de disponibilidade/preço real, dados estruturados ou metadados comerciais.
- [ ] Economia em reais só se preço e referência válidos, mesma variante/condição; porcentagem coerente; frete/parcelamento/cupom explicados quando aplicável.
- [ ] Legado pescaoferta.com mapeado em UI/SEO/OG e assets; allowlist justificada (jurídico, histórico, interno). Não renomear contratos por busca/replace global.
- [ ] Ações reais mantidas, rotas e links íntegros, estados e textos acessíveis, layouts sem overflow no mobile.
- [ ] Metadados canonical/OG/Twitter/JSON-LD/sitemap/noindex corretos; nenhum dado estruturado fictício.
- [ ] Políticas jurídicas não tiveram alteração material não aprovada; nenhum tracker novo ou dado pessoal exposto.

## Gates técnicos (conforme ambiente e scripts reais)

`bunx tsc --noEmit` | `bun run lint` | `bunx vitest run` | `bun run build` | `bun run test:visual`. Use fixtures controladas e não dados reais; não instalar dependências arbitrárias. Teste viewport mobile e desktop, teclado/foco, contraste, formulários, links externos, estado de conta. Preserve testes de segurança e não altere snapshots para ocultar regressão. Graphify update conforme AGENTS.

## Handoff e evidência

| Superfície | Arquivos | Estado testado | Critérios | Resultado | Evidência / bloqueio |
|---|---|---|---|---|---|
| Preencher pelo agente | — | — | — | PASS / FAIL / NOT RUN | — |

Reportar comandos e saídas reais, desvios, gates faltantes, regressões, rollback por diff/commit seguro sem reescrever histórico. Não declarar deploy realizado. Para nova sessão, verificar leitura da governança; reportar se não for possível executar. Sem alteração de dados reais, infra, conta ou flags sem autorização.
