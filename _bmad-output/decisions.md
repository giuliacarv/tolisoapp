# Registro de decisões

## Confirmadas pelo usuário

### DEC-001 — BMAD considera este projeto um monorepo

- Decisão: repo_topology=monorepo.
- Origem: resposta explícita “Confirmar os padrões”.
- Efeito: setup BMAD v7.1.0 salvo em _bmad/config.toml.

### DEC-002 — Design System principal

- Decisão: design_system=src/styles.css (Solaris).
- Origem: mesma confirmação do usuário.
- Efeito: não introduzir tema alternativo no MVP.

### DEC-012 — O MVP pode começar sem cupons

- O primeiro lançamento pode ter somente ofertas de produtos verificadas. Cupons ficam opcionais e a interface deve indicar quando não houver cupons disponíveis.
- Origem: resposta “sim” de 02/12/2026 à pergunta “O MVP pode começar sem cupons?”.

### DEC-013 — Pesquisa manual assistida por IA e meta inicial do catálogo

- Decisão: a pesquisa de candidatos será manual, com IA como apoio para encontrá-los. O usuário será responsável por gerenciar, revisar, atualizar e retirar os itens. A meta inicial é de aproximadamente 20 cadastros no total, somando produtos com desconto e cupons; a divisão depende do que puder ser verificado.
- Origem: resposta explícita do usuário em 02/12/2026.
- Limite: IA ajuda a localizar candidatos; não comprova permissão, preço, disponibilidade, destino ou validade nem aprova publicação. DEC-012 continua permitindo zero cupons. Fonte específica, evidência de uso e cadência de revisão permanecem pendentes.

### DEC-014 — Painel próprio para gerenciar o catálogo

- Confirmada pelo usuário em 03/12/2026: painel administrativo dentro do próprio EconomizAI, com planejamento profissional. Não adotar Bling/Baserow para esta função nesta proposta.
- Escopo desta passagem: planejamento e prévia conceitual, sem implementar funcionalidades, aplicar SQL remoto, conceder papel administrativo ou publicar.
- Propostas técnicas documentadas, ainda sem homologação: rascunhos privados separados da versão pública; owner/editor; publicação transacional com revisão, concorrência e auditoria; identidade Solaris; execução em fatias na spec ECO-P1-04.
- Mantidos: responsabilidade editorial do usuário, meta aproximada e cupons opcionais (DEC-012/013), fonte comercial ainda pendente. Painel não comprova direitos, preços ou disponibilidade.

### DEC-015 — Exclusão autogerenciada e retenção da conta

- Confirmada pela responsável em 06/12/2026: concluir a gestão de conta do usuário final com exclusão iniciada no painel, reautenticação por código enviado ao e-mail e confirmação explícita.
- Regra operacional: após confirmação, remover a identidade da conta e os dados ativos vinculados (perfil, favoritos e histórico); apagar neste navegador os dados locais associados ao titular. Não aplicar período genérico adicional de retenção. Em outros navegadores, dados locais permanecem até que sejam apagados ali.
- Exceções: conservar somente os dados específicos exigidos por obrigação legal/regulatória e pelo período aplicável; cópias técnicas seguem o ciclo configurado pelo provedor. A política continua sujeita a revisão jurídica.
- Limites: nenhuma conta real será apagada nesta execução; o endpoint precisa da chave privada do Supabase apenas no servidor. Referências que impeçam a exclusão devem falhar sem apagar dados e precisam de tratamento operacional.
- Atualização operacional em 07/12/2026: aplicado no Supabase o template **Magic link or OTP** com o assunto e o corpo genéricos registrados em `db/auth-templates/magic-link.html`. A copy anterior identificava apenas o painel administrativo, embora o mesmo template também seja usado pelo OTP de exclusão da conta. A versão nova mantém `{{ .Token }}`, remove o link exclusivo de `/admin/login` e foi confirmada após recarregar o Dashboard. Nenhum e-mail de teste foi enviado; a entrega real, o fluxo de exclusão e a revisão jurídica/editorial permanecem pendentes. Para rollback, restaurar o conteúdo anterior registrado no histórico desta decisão e em `db/auth-templates/README.md`.


## Decisões de implementação desta missão

### DEC-003 — Saída BMAD e backlog canônicos

- Decisão: usar _bmad-output/ como raiz de documentos operacionais e manter apenas um PRD e um backlog.
- Motivo: setup BMAD registra core.output_folder nesse caminho para repositório único; evita arquivos paralelos.
- Reversível: sim, se a estrutura do repositório mudar; atualizar um único índice e links.

### DEC-004 — Workspace canônico local

- Decisão: esta sessão usa C:/Users/Usuário/Documents/ToLiso_Git.
- Evidência: diretório de trabalho recebido; a localização exata G:/Meu Drive/ToLiso_Git não existe.
- Limite: não procuramos nomes alternativos de projeto pelo disco inteiro nem apagamos a pasta histórica.

### DEC-005 — Claude recebe mirror de skills em vez de symlink

- Decisão: .agents/skills é a fonte; .claude/skills é gerado por script com hashes.
- Motivo: teste de symlink neste Windows retornou EPERM; copiamos bundles completos e não somente SKILL.md.
- Limite: deve executar sync após alterar uma skill e check antes de handoff; edição direta no mirror será sobrescrita.

### DEC-006 — Skills selecionadas sem loops automáticos concorrentes

- Decisão: instalar DZHNG e especialistas de TDD, debugging e segurança; não habilitar GStack, Ralphy ou BMAD Loop.
- Motivo: composição atual cobre planejamento/execução/revisão; alternativas repetem funções ou trazem auto-commit/loop contínuo; detalhes em skills-inventory.md.

### DEC-007 — Não persistir modelos ou capacidades BMAD sugeridos

- Decisão: manter _bmad/custom/config.user.toml e capacidades sem valores definidos nesta missão.
- Motivo: detector encontrou CLIs, mas as sugestões de tiers não são identificadores de modelos confirmados para persistência e não havia preferência para permissões, subagentes ou destinos. Não ampliar permissões.

### DEC-008 — Sem migração, escrita de catálogo ou publicação nesta execução

- Decisão: nenhuma migration remota, escrita de catálogo, mudança de plano/conta/host, deploy, push ou commit nesta execução. Uma migration local de grants foi preparada para revisão.
- Motivo: acesso de produção e publicação não foram autorizados; a conta Netlify correta não está conectada. Consultas remotas foram somente de leitura.

### DEC-009 — Nenhum P0 local de aplicativo a corrigir agora

- Decisão: não modificar `src/` sem falha reproduzível. Após nova consulta read-only, um desvio P1 de grants do catálogo foi identificado; `db/schema.sql` foi endurecido e uma migration local foi preparada, ainda sem validação/aplicação remota.
- Motivo: o advisor e `information_schema` mostram grants extras nas quatro tabelas públicas. O ajuste fica limitado à estrutura e defaults do papel `postgres`; ACL de `supabase_admin` não foi alterado. A falta de `.env.local` segue sem contorno por cópia de credenciais.

### DEC-010 — Lint exclui o espelho gerado de Claude Code

- Decisão: ESLint ignora `.claude/**`; `.agents/**` já era ignorado.
- Motivo: as skills distribuídas incluem scripts de terceiros e são validadas por hash/licença, não pelo estilo do app. A formatação interna upstream gerava mais de 1.500 falsos erros quando o lint percorria o espelho.
- Verificação: `bun run lint` passou depois da alteração; o sincronizador local continua dentro do lint.

### DEC-011 — Imagens editoriais do hero são eager

- Decisão: `HeroProof` declara `loading="eager"` para imagens visíveis no bloco inicial.
- Motivo: a primeira rodada visual encontrou o SSR promovendo essas imagens a eager enquanto o cliente as rebaixava a lazy, gerando mismatch de hidratação.
- Verificação: 34 testes visuais direcionados passaram após a alteração, sem repetir o aviso; snapshots ficaram intactos.

### DEC-016 — Planejar cinco métodos de entrada afiliada no admin

- Data: 07/12/2026. Pedido explícito: planejamento de manual, CSV, URL assistida, feed e API pelo `/admin`; o usuário pediu priorizar duas opções mais fáceis de conseguir acesso.
- Decisão de escopo: todas as entradas usam o editor/revisão/publicação existentes. Lotes precisam de prévia, resultado persistente por item e retomada; sincronização propõe atualização sem sobrescrever edição humana ou publicar automaticamente. Preservar dados/IDs exige evolução aditiva do banco, ensaiada antes de qualquer aplicação autorizada.
- Recomendação técnica provisória: provar primeiro Awin e Mercado Livre. Awin admite sites de ofertas e documenta feeds; Mercado Livre já tem suporte parcial e geração oficial de links. Isso não comprova que sejam universalmente os dois de aprovação mais fácil, nem acesso a feed/API ou permissão do nosso canal. Endpoint e capacidades só são fixados após prova de acesso; alternativas Amazon/Shopee seguem condicionais.
- Plano: [ECO-P1-04/product-intake](specs/ECO-P1-04-admin/product-intake/README.md). Requisitos REQ-ADM-07/08; item ECO-P1-04 no único backlog. Não cria outro PRD, painel ou backend.
- Autorização desta passagem: documentação e pesquisa. Sem código de aplicação, contas, aceitação de termos, credenciais, migrations, dados reais, commit, push ou deploy. Estimativas são preliminares, sem promessa de aprovação/prazo externo.
- Aditamento a pedido do usuário: os métodos 2–5 (URL, CSV, feed e API) ficam pausados até o método 1 (manual) funcionar integralmente. A fatia 00 também aguarda o gate para não iniciar conectores antes da base manual aprovada. Os seis critérios objetivos e a evidência requerida estão no plano; somente após registrar o gate como aprovado em `verification.md` e `current-state.md` retoma-se a sequência. Esta atualização não autoriza implementação.

### DEC-017 — Identidade comercial para evitar cupons duplicados

- Regra local implementada: dois cupons com código são a mesma identidade comercial quando loja, código normalizado (NFKC, sem espaços, maiúsculas), tipo/valor do desconto, pedido mínimo, instante de validade e termos normalizados coincidem. Títulos, descrições e URLs não alteram a identidade.
- Resultado: criação ou edição que colida com outro cupom/rascunho retorna conflito, preserva o cadastro atual e os campos do formulário. A mesma loja pode reutilizar o código se mudar desconto, pedido mínimo, validade ou termos. Benefícios automáticos sem código não entram nesta regra.
- Limite do modelo: cupons sem segmentação por produto não conseguem representar campanhas idênticas destinadas a grupos de produtos distintos; se esse campo surgir, reavaliar a identidade. A regra não comprova validade do cupom no checkout.
- Segurança operacional: conflitos de duplicidade não criam evento novo na trilha append-only. A retenção formal ainda não foi definida; nenhuma migration, escrita remota ou publicação foi feita nesta etapa.
- Evidência: testes unitários de identidade, reutilização com condições distintas e edição do próprio cupom; Playwright desktop/mobile verifica conflito e preservação dos campos.


### DEC-018 — Geração de links afiliados no editor existente

- Data: 08/12/2026. O pedido de implementação autoriza esta extensão do formulário manual já existente. As demais modalidades de entrada previstas em DEC-016 continuam sujeitas ao gate específico.
- A oferta mantém a identidade comercial, a URL original e o vínculo de afiliação. O runtime privado concentra credenciais criptografadas, configuração, diagnósticos e reservas de geração. A revisão humana existente continua obrigatória.
- Shopee usa a Affiliate Open API oficial e libera o automático depois de um teste bem-sucedido com a configuração atual. O Mercado Livre oferece ensaio administrativo das URLs e mantém a inserção do link oficial como alternativa. A automação comercial exige confirmação do programa, evidência e ativação explícita. Os identificadores passam a valer para novas gerações. Atualizações em cadastros selecionados ou em todos os cadastros preparam rascunhos para revisão.
- Contrato, fontes e procedimento: [Affiliate Link Engine](specs/ECO-P1-04-admin/affiliate-link-engine.md).

## Decisões pendentes do responsável

Ver backlog para fonte e evidência de permissão do catálogo, cadência de revisão, conta e domínio, revisão jurídica e proteção contra senhas vazadas. O responsável editorial é o usuário e a meta inicial aproximada de 20 registros totais está registrada em DEC-013.

### DEC-019 — Nome público do site: pescapromo.com

- Decisão: textos, títulos, metadados e modelos de e-mail passam a usar “pescapromo.com” no lugar de “Tô Liso”.
- Origem: respostas “Sim” e “Faça você” da Giulia em 08/12/2026.
- Limites: logos, selos, ilustrações, a imagem de compartilhamento e o brandbook em `docs/brand/` seguem com a marca Tô Liso até chegarem os novos arquivos. Chaves de armazenamento e nomes internos (`toliso`) não mudam, para não apagar dados salvos no navegador. Os modelos de e-mail só valem no Supabase depois de aplicados lá.
