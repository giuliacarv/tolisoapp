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

## Decisões pendentes do responsável

Ver backlog para fonte e evidência de permissão do catálogo, cadência de revisão, conta e domínio, revisão jurídica e proteção contra senhas vazadas. O responsável editorial é o usuário e a meta inicial aproximada de 20 registros totais está registrada em DEC-013.
