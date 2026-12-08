# Plano de testes e correções para cadastro de produtos e cupons

Data: 07/12/2026. Status: bloqueio P0, cadastro manual, CRUD/idempotência de cupons, identidade comercial duplicada e auditoria sanitizada de retries/conflitos implementados localmente; Vitest passou 236/236 e suíte visual completa 186/186. Gate manual em homologação Supabase NÃO PASSOU; métodos 2–5 permanecem pausados até o caminho 1 funcionar perfeitamente pelos critérios de [product-intake](product-intake/README.md). Vinculado a ECO-P1-04 e REQ-ADM-02/03/06/07/08.

## Baseline do diagnóstico inicial

Os resultados desta seção foram coletados antes das correções locais registradas ao final deste documento.

Execução no checkout corrente. O Playwright está configurado para sandbox local, estado temporário fora do repositório e variáveis Supabase vazias. Nenhum dado remoto foi escrito.

| Verificação | Resultado observado | O que demonstra |
| --- | --- | --- |
| `bunx vitest run tests/unit/admin-corrections.test.ts tests/unit/admin-domain-and-operations.test.ts tests/unit/admin-workspace-database.test.ts tests/unit/admin-extraction-security.test.ts tests/unit/coupon-rules-and-filters.test.ts tests/unit/catalog-manifest.test.ts` | Falhou: quatro suítes administrativas não coletaram testes por `Cannot find module './ingestion'` em `src/domain/admin/source-registry.ts`. As duas suítes independentes passaram, total de 23 testes. | Regras/filtros públicos de cupom e manifesto do catálogo passaram; testes de domínio, persistência, extração e correção do admin não foram executados. |
| `bunx tsc --noEmit` | Falhou. Inclui módulo `./ingestion` ausente, tipos de `sourceRegistry` incompatíveis no default/normalizador, `ZodEffects` usado dentro de `z.discriminatedUnion` e fixture do teste SQL sem `sourceRegistry`. | A árvore atual não fecha os contratos/tipagens da configuração administrativa. |
| `bun run test:visual -- tests/visual/admin-operations.spec.ts --project=desktop --grep "rotas secundárias carregam corretamente"` | Vite repetiu erro 500 ao carregar `./ingestion`; execução interrompida antes de chegar às asserções do navegador. | As telas `/admin/produtos` e `/admin/cupons` não puderam ser verificadas visualmente neste checkout. |

O relatório histórico em `verification.md` contém execuções verdes anteriores. Elas não anulam as falhas reproduzidas agora no estado corrente.

## Achados verificáveis

1. **Bloqueio compartilhado do painel:** `src/domain/admin/source-registry.ts` importa `./ingestion`, mas `src/domain/admin/ingestion.ts` não está presente. `settings.ts` importa o registro de fontes durante a inicialização do workspace, então o erro atinge rotas de produto e cupom antes de suas jornadas renderizarem.
2. **Tipagem incompleta do registro de fontes:** `source-registry.ts` aplica `.refine()` ao objeto da opção `confirmed/rejected` antes de compô-la com `z.discriminatedUnion`, e a inferência/defaults não satisfazem `AdminWorkspaceSettings`. O diagnóstico `tsc` também apontou um fixture de `admin-workspace-database.test.ts` que não fornece o campo novo `sourceRegistry`.
3. **Cobertura de produto manual já escrita, mas bloqueada:** `tests/visual/admin-manual-product.spec.ts` contém quatro cenários: persistência após recarga e novo cadastro, retry após falha, conflito concorrente e entrada pelo caminho Ofertas. A suíte não pôde rodar por causa do bloqueio compartilhado.
4. **Cobertura visual de cupom é insuficiente:** `admin-operations.spec.ts` visita `/admin/cupons` para confirmar heading/overflow, mas não cria, salva, edita, publica, pausa ou recarrega cupom.
5. **Risco de duplicação ao repetir novo cupom:** o contrato `saveAdminCoupon` não recebe `requestId`; `saveAdminCouponOp` cria IDs aleatórios quando `id` está ausente e adiciona o registro ao catálogo. Uma repetição após timeout/resposta perdida pode criar outro cupom. É um achado estático do código; o cenário ainda não foi reproduzido por teste automatizado porque a suíte administrativa não carrega.

O código atual já tem guardas de domínio para percentual até 100, valor de desconto, compra mínima não negativa no schema de entrada, HTTPS, validade futura, domínio da loja, papel owner para publicar, referência de permissão e snapshot de conferência associado aos campos comerciais. Esses contratos precisam de regressão automatizada; não foram validados nesta execução por causa do bloqueio acima.

## Plano priorizado — RED antes de correção

### P0 — Restaurar compilação e carregamento administrativo

Antes de mexer no fluxo comercial:

- Escrever testes puros para registro/default de fontes: as duas fontes previstas; capacidades únicas; prova `unknown/confirmed/rejected`; referência HTTPS segura; conexão não testada; normalização de configuração antiga sem `sourceRegistry`.
- Confirmar a falha dos testes com motivo esperado, depois implementar o módulo compartilhado que os consumidores atuais realmente requerem. Resolver o discriminador Zod e tipar defaults/normalização sem cast que esconda a validação. Atualizar fixtures de banco pelo helper canônico de settings.
- Repetir os testes do módulo em RED/GREEN, em seguida as quatro suítes administrativas atualmente bloqueadas. Rodar `bunx tsc --noEmit` e o teste visual read-only de rotas de Produtos/Cupons em desktop/mobile.

Aceite: importação do painel sem 500; settings novos/antigos normalizam corretamente; testes administrativos coletam e passam; fixtures representam integralmente o contrato. Esta correção não libera CSV, URL, feed ou API.

### P1 — Fechar o gate de cadastro manual de produtos

Reusar os quatro testes visuais existentes e cobrir as lacunas do [gate manual](product-intake/README.md): criar rascunho incompleto e completá-lo em sessão nova; IDs distintos em dois cadastros; request repetido com mesma chave/conteúdo retorna o mesmo ID; mesma chave com conteúdo diferente conflita; validação por campo; papéis no servidor/banco; publicação, leitura pública de homologação, pausa/expiração e auditoria.

Testar primeiro em PGlite/isolamento local para lógica e RLS; depois, quando autorizado, executar a jornada no Supabase de homologação com operador e registro de teste controlados. O sandbox local sozinho não passa o gate. Critérios e evidência vão em `product-intake/README.md` e `verification.md`. Os métodos de entrada 2–5 continuam pausados até todos os critérios passarem.

### P1 — Tornar o cadastro de cupons confiável

Escrever testes antes de cada correção:

- **Criar e retentar:** falha depois da gravação e antes da confirmação ao browser; retry com a mesma chave mantém um ID/evento; chave repetida com payload divergente retorna conflito. Persistir a idempotência no repositório administrativo, sem confiar só no estado do componente.
- **Salvar rascunho e retomar:** código normalizado, oferta automática sem código, desconto percentual/fixo/frete/especial, compra mínima vazia e datas/timezone; fechar/reabrir e recarregar preserva os campos confirmados. Falhas de rede/backend deixam conteúdo e apontam erro por campo quando aplicável.
- **Validar/publicar:** rejeitar código vazio para cupom com código, percentual acima de 100, valor inválido, compra mínima negativa, validade vencida, URLs inseguras ou de outra loja e falta de referência/permissão. Confirmar que salvar código não marca validação; só check humano explícito registra evidência.
- **Revisar/editar:** mudança em qualquer campo comercial invalida snapshot; edição de cupom publicado preserva versão pública; versão concorrente apresenta conflito e nunca sobrescreve; republicação exige conferência atual; pausa retira da projeção sem apagar ID.
- **Acesso e experiência:** owner/editor/visitante, invocação direta do server function, formulário acessível por teclado, erro associado ao campo, status anunciado, desktop/mobile/280/1920 e proteção contra perder rascunho não salvo ao navegar/recarregar.

Adicionar Playwright de CRUD de cupom; hoje só existe navegação/overflow da rota. Manter testes de serviço e SQL/PGlite com produto real da implementação, sem mockar a regra inteira. Fixtures permanecem privadas, explicitamente de teste e fora da vitrine pública.

### P2 — Otimizar manutenção e operação

- Comparar validações de tela e servidor pelos mesmos casos; extrair função pura compartilhada somente se os novos testes demonstrarem divergência ou duplicação relevante. Servidor continua autoridade final.
- Medir passos/campos ausentes e mensagens de erro na jornada manual; priorizar preenchimento e retorno ao campo inválido sem alterar copy pública aprovada.
- Acompanhar volume de retries, conflitos e duplicatas em log administrativo sanitizado; sem cupom/código ou segredo em telemetria.

## Ordem de execução e limites

`P0 import/settings → P1 manual produto e seu gate → P1 CRUD de cupom; depois do gate manual, retomar a fatia 00 e os métodos 2–5 conforme o plano de intake.` A implementação do cupom existente é uma trilha de CRUD separada e não libera os métodos de entrada afiliada pausados.

Para cada fix: adicionar um teste de comportamento, ver a falha esperada, implementar o mínimo, confirmar o verde focado e executar a suíte necessária do projeto. Nenhum teste desta execução usou Supabase remoto.

## Execução local — 07/12/2026

- P0 concluído localmente: o contrato de fontes consumido pelas configurações administrativas foi restaurado sem executar conexões externas; a validação de evidência foi movida para depois da união discriminada do Zod; os arrays readonly do schema correspondem aos tipos do workspace; a fixture PGlite usa defaults canônicos. Nenhum conector foi liberado.
- P1 manual, evidência local: testes de serviço cobrem replay concorrente com mesmo ID, conflito quando a mesma chave recebe conteúdo diferente e IDs distintos em dois cadastros consecutivos. Os quatro cenários visuais existentes de Produtos/Ofertas passaram em desktop/mobile; dois novos também passaram 2/2 cada: persistir e completar rascunho sem preço após recarga, e perder a resposta após gravação e repetir com o mesmo ID sem duplicar a fila.
- Validação: `bunx tsc --noEmit` PASS; `bun run lint` PASS; Vitest completo PASS, 36 arquivos/229 testes; build client/SSR Netlify PASS; `bun run check:agent-skills` PASS; Graphify atualizado; `git diff --check` PASS.
- Playwright completo: 160/162 na primeira execução. As duas falhas eram o seletor amplo do campo de código em `/redefinir-senha`; a repetição direcionada com o nome acessível específico passou 2/2 em desktop/mobile. O teste de largura do registro de fontes passou 2/2 em 280/1920 px. Os dois novos casos manuais passaram 4/4 no total; nenhum snapshot foi atualizado.
- O gate manual permanece aberto: persistência Supabase real, owner autorizado, revisão/publicação/retirada em homologação e leitura pública ainda não foram comprovados. Métodos 2–5 permanecem pausados.

### Atualização do cadastro de cupons — 07/12/2026

- A criação de rascunho agora exige requestId; a UI cria uma chave por formulário e mantém a chave durante a tentativa. O servidor grava hash e resposta na mesma transação do cupom/evento; retry idêntico devolve o mesmo registro e conteúdo divergente produz conflito, sem duplicar o cupom. Edições continuam protegidas por versão.
- Testes de unidade reproduzem retry concorrente e conflito com conteúdo alterado; Playwright cobre criação, edição, recarga e preservação/erro por campo em desktop e mobile. Quatro cenários visuais passaram.
- TypeScript, lint, build e Vitest completo (37 arquivos/231 testes) passaram. A suíte visual integral anterior passou 166/166; os novos cenários focados passaram 4/4 depois disso. Não houve execução remota.
- Permanecem pendentes a homologação Supabase/owner e a publicação isolada; este trabalho não libera conectores de fontes.

### Revisão da barra fixa do editor — 07/12/2026

- A crítica das capturas integrais apontou possível sobreposição da barra fixa. A validação em viewport real mostrou que a captura `fullPage` era enganosa: o `fieldset` reserva espaço inferior e o último campo fica pelo menos 8 px acima da barra ao rolar até o fim.
- Novo teste visual percorre 280, 390, 1280 e 1920 px nos perfis desktop e mobile; passou 2/2 e confirmou ausência de overflow horizontal. Nenhuma alteração de layout foi necessária.
- O clipping de nomes longos ocorre dentro de inputs de linha única; o valor permanece editável e o cursor acompanha a edição. Não foi identificado defeito funcional que justifique mudar o componente.

## Reexecução do plano e ajustes — 07/12/2026

- TDD do erro de cupom: o teste visual primeiro falhou porque o campo inválido não recebia foco. Depois da correção, o campo recebe foco e liga a mensagem de erro via `aria-describedby`; o formulário preserva os valores. O teste passou em desktop e mobile.
- CRUD local de cupom: Playwright cobre criar/editar/recarregar rascunho, normalização do código, erro por campo, benefício automático temporário e repetição após resposta perdida sem duplicar registro. A idempotência também tem regressão unitária para replay concorrente e conflito quando a chave recebe outro payload. Os dados são isolados de teste, sem publicação comercial.
- Correção responsiva baseada em reprodução: a sequência completa reproduziu sobreposição a 280 px quando o rascunho mostrava ações adicionais na barra fixa; a reserva CSS fixa não cobria a altura variável. O editor agora mede a barra, observa mudanças de tamanho e reserva dinamicamente a altura mais 8 px. Testes verificam a geometria em 280, 390, 1280 e 1920 px, sem overflow horizontal.
- Resultado focalizado: `bun run test:visual -- tests/visual/admin-operations.spec.ts tests/visual/admin-manual-product.spec.ts tests/visual/admin-coupons.spec.ts --project=desktop --project=mobile` PASS, 40/40. Inclui rotas admin, cadastro manual e cupons em desktop/mobile.
- Auditoria P2 implementada no repositório administrativo: `coupon_create_replayed`, `coupon_create_conflict`, `coupon_edit_conflict` e `coupon_public_version_conflict` aparecem na trilha append-only `/admin/atividade`. Os eventos usam ação, motivo fixo e ID genérico da operação; não guardam código, título, URL, conteúdo, ID do cupom ou requestId. O workspace devolve os 100 eventos mais recentes à interface; o histórico subjacente segue append-only, sem expurgo. A política formal de retenção ainda é pré-condição para ativação remota. Esses eventos contam retries que evitam duplicação e conflitos; não detectam o mesmo código submetido com um requestId novo.
- Identidade de duplicidade definida e implementada localmente (DEC-017): loja + código normalizado + tipo/valor + pedido mínimo + instante de validade + termos normalizados. Títulos, descrições e URLs não contam; ofertas automáticas sem código são excluídas. Ao colidir com outro cupom ou rascunho, o servidor devolve conflito sem salvar outra linha, a tela mantém os campos e orienta reabrir o cadastro existente. Reutilizar o código continua permitido quando muda validade, desconto, mínimo ou termos; uma edição do próprio registro não conflita. Essa validação não adiciona evento novo enquanto a retenção formal não estiver decidida.
- TDD da auditoria: as asserções de retry e conflito falharam antes da instrumentação por não haver eventos; após a mudança, a suíte focada passou 4/4, incluindo conflitos de versão do rascunho e pública sem dados comerciais.
- Gates repetidos após os ajustes: `bunx tsc --noEmit` PASS; `bun run lint` PASS; `bunx vitest run` PASS, 37 arquivos/236 testes; `bun run build` PASS para client/SSR Netlify; `bun run check:agent-skills` PASS (57 skills); `graphify update .` concluído; `git diff --check` PASS, com avisos de normalização LF/CRLF.
- Suíte visual completa: a primeira rodada registrou 179/180 porque a medição da rolagem desktop ocorreu antes de a geometria estabilizar. A asserção agora espera o campo realmente ficar acima da barra, sem enfraquecer o critério; o caso isolado passou 3/3. A rodada anterior passou 180/180, as subsequentes 182/182 e 186/186 em desktop, mobile, 280 px e 1920 px. A última rodada cobre duplicidade comercial e usa códigos únicos nos fixtures para evitar colisões entre os projetos desktop/mobile que compartilham o workspace temporário.
- Nenhum acesso, gravação ou migration Supabase ocorreu. Testes locais não comprovam a persistência Supabase, owner autorizado, autorização na hospedagem, publicação/retirada e leitura anônima em homologação. Portanto, o gate do método 1 continua **NÃO PASSOU** e os métodos 2–5 seguem pausados.
- P2 remoto pendente: formalizar política de retenção antes de ampliar a instrumentação da trilha em homologação/produção. A regra atual é append-only, com projeção dos 100 mais recentes; qualquer expurgo exige decisão compatível com auditoria e privacidade. A detecção de duplicidade está definida e coberta localmente, mas não foi homologada com Supabase/owner.

## Paridade de validação cliente/servidor — 07/12/2026

- TDD reproduziu uma divergência: a tela exigia código em rascunho manual, mas `saveAdminCouponOp` aceitava código vazio até para cupom manual. A operação agora aplica a mesma exigência; benefício automático sem código segue permitido. O teste unitário falhou antes do ajuste e passou depois.
- Os limites de tamanho dos campos agora vêm de `ADMIN_COUPON_FIELD_LIMITS`, compartilhada pelo schema Zod e pelo formulário (`maxLength` em título, descrição, código, URLs e termos; referência de permissão também limitada). O teste visual primeiro falhou nos atributos ausentes e depois passou em desktop/mobile (2/2). Nenhuma copy foi alterada.
- A revisão confirmou paridade dos valores numéricos e validade para publicação; o servidor mantém validação mais estrita de HTTPS/domínio da loja como autoridade final.
- Gates finais: TypeScript PASS; lint focalizado dos seis arquivos alterados PASS; Vitest completo com `--maxWorkers=2` PASS (38 arquivos/239 testes); build client/SSR Netlify PASS; `bun run check:agent-skills` PASS (57); Graphify atualizado; `git diff --check` PASS com avisos LF/CRLF. `bun run lint` global ainda aponta nove erros Prettier em arquivos fora desta mudança. Uma execução padrão da suíte teve dois timeouts e a serial sofreu falha de alocação; os casos afetados passaram isolados e a execução limitada a dois workers passou integralmente.
- Sem conexão, gravação ou migration remota. O gate do caminho 1 segue NÃO PASSOU; métodos 2–5 continuam pausados.

## Jornada manual de produto — 07/12/2026

- A primeira etapa tem cinco campos: nome obrigatório e loja, categoria, preço e link original opcionais. Ela abre o editor; preço ausente segue válido para completar depois. O formulário continua com dois passos e não houve campo obrigatório ausente identificado nessa etapa local.
- TDD encontrou que `createManualDraftOp` aceitava rascunho sem nome, embora o formulário exigisse o nome. A operação agora rejeita nome ausente/vazio (exceto quando reaproveita produto canônico e herda seu nome). Teste unitário falhou antes e passou depois; rascunho nomeado sem preço continua aceito.
- Antes, nome em branco após espaços, preço inválido e URL não HTTPS exibiam a mesma mensagem genérica sem marcar/focar a entrada. Agora a mesma copy é associada ao campo inválido por ARIA e recebe foco. Nenhum texto foi reescrito.
- Playwright passou 2/2 em desktop/mobile; o caso percorre nome, preço e link e confere ausência de overflow em 280, 390, 1280 e 1920 px. Vitest completo: 39 arquivos/241 testes. TypeScript, lint global, build client/SSR, skills, Graphify e `git diff --check` passaram; lint global tem três avisos de Fast Refresh em preview de teste.
- Não foi medida a duração de trabalho de uma pessoa operadora; os testes comprovam o fluxo e os erros, não produtividade real. Sem operação remota; o gate manual do caminho 1 segue NÃO PASSOU e métodos 2–5 permanecem pausados.

## Estado da suíte visual ampla — 07/12/2026

- Os novos testes de validação do nome de produto e dos limites de cupom passaram isoladamente em desktop/mobile (4/4). Os casos administrativos alcançados nas rodadas amplas também passaram; nenhum snapshot foi atualizado.
- As rodadas completas não encerraram com relatório confiável: uma perdeu o servidor dev com código 255 e produziu `ERR_CONNECTION_REFUSED`; outra recebeu `EPERM` ao renomear `routeTree.gen.ts` durante uma execução móvel e terminou com código 255. O teste de inspeção temporária do menu de conta foi listado com `x`; sem artefato isolado não atribuímos sua causa a esta correção.
- Havia múltiplos Playwright ativos no mesmo checkout, em portas 8083/8085/8086. O Vite e o Playwright compartilham arquivos gerados e diretório de resultados, o que torna a execução concorrente inválida para comparação. A suíte ampla fica **INCONCLUSIVA** e deve ser rodada novamente quando o workspace estiver livre; não contar os erros de conexão/renomeação como falhas funcionais destes formulários.
- Sem alteração adicional de código para contornar processos concorrentes. Gate manual Supabase permanece **NÃO PASSOU**; métodos 2–5 continuam pausados até aprovação formal da jornada do método 1. Política de retenção e medição com operador seguem pendentes.

## Revalidação do runner e dos fluxos locais — 07/12/2026

- O runner visual agora zera explicitamente as variáveis de provedor/IA herdadas pelo processo Playwright. O teste de API key que falhava quando `.env.local` apresentava credenciais de servidor passou em desktop e mobile (2/2), sem chamada a provedor. O boot do Vite excedeu 120 s nesta máquina; a configuração permite até 300 s localmente e mantém 120 s no CI.
- Reexecução combinada de `admin-coupons.spec.ts` e `admin-manual-product.spec.ts`: 23/26. Três cenários expiraram durante gravação/navegação no lote longo; a repetição exata desses cenários em execução isolada passou 6/6 (desktop/mobile). Os casos não reproduziram isoladamente.
- Nos cenários focados, CRUD/reload, idempotência/retry, conflito comercial, validação/foco, preservação de campos e conflito de versão foram exercitados. Nenhum snapshot foi atualizado.
- TypeScript, lint global e `git diff --check` passaram após o ajuste do runner; Graphify foi atualizado. O diff check reporta apenas avisos de normalização LF/CRLF. A suíte visual completa não foi reexecutada após este ajuste; a última rodada ampla anterior ficou em 192/194, com as duas falhas no teste de API key já cobertas pela reexecução focada 2/2.
- Nenhuma escrita, migration ou chamada ao Supabase foi feita nesta revalidação. O gate de homologação do método 1 permanece **NÃO PASSOU**; métodos 2–5 continuam pausados. Política formal de retenção e medição com operador real seguem pendentes.
- Ao retomar a validação ampla, já havia runners Playwright/Vite ativos nas portas 8087 e 8089, variando de três a nove processos. Não iniciei uma terceira suíte nem encerrei processos alheios; a suíte completa segue pendente até o checkout ficar livre.

## Rechecagem do checkout após falha do Vite — 07/12/2026

- A execução ampla posterior enumerou 204 testes e encerrou com falhas de infraestrutura/transformação, incluindo `ERR_CONNECTION_REFUSED`. O Vite informou marcadores de merge temporários em `src/routes/ofertas.index.tsx` e `src/services/extraction/ai-enrichment.server.ts`; por isso, essa rodada não é evidência de falha funcional dos formulários.
- Após a resolução local dos marcadores, passaram `bunx tsc --noEmit`, `bun run lint`, Vitest (41 arquivos/256 testes), `bun run build`, `graphify update .` e `git diff --check`. Os três casos focados de cupom executados em desktop passaram; a sessão do comando deixou de estar disponível antes de recuperar o resultado mobile. Como havia outros servidores/execuções no checkout compartilhado, não iniciei runner adicional nem interrompi processos alheios.
- A última suíte visual ampla completa aprovada segue sendo 194/194, registrada acima; a retestagem visual posterior permanece inconclusiva até o checkout ficar livre. Nenhum snapshot foi atualizado nem houve escrita/migration Supabase nesta rechecagem.
- A homologação Supabase/owner e a jornada completa do método 1 continuam pendentes. O gate permanece **NÃO PASSOU**; métodos 2–5 e a fatia preparatória 00 continuam pausados. Retenção formal da auditoria e medição com operador também seguem pendentes.

## Validação após conciliação das sessões locais — 07/12/2026

- TypeScript, lint, build Netlify e Vitest completo passaram (41 arquivos/256 testes). A rodada Playwright focada de cartões, cupons e IA passou 16/16 em desktop/mobile.
- No teste responsivo de 280/1920 px, 16/18 cenários passaram: todos os checks de overflow passaram, mas os screenshots da home diferiram das baselines depois da espera pelo carregamento das imagens. Snapshots não foram atualizados; a diferença exige revisão visual antes de nova decisão.
- Não houve escrita/migration Supabase, chamada real a provedor, push ou deploy. A suíte visual global não foi repetida após a integração.
