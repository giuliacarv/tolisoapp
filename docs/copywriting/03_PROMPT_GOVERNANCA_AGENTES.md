# Prompt — instalar governança editorial em AGENTS.md e CLAUDE.md

Execute esta etapa antes de tocar em copy de UI. Trabalhe no root real do repositório; confirme o estado atual e preserve instruções existentes, inclusive bloco histórico LOVABLE e sua restrição posterior, Graphify, Git, Supabase/Netlify, segurança e fluxo BMAD. Não sobrescreva os arquivos inteiros.

1. Faça merge dos sete arquivos de `docs/brand/` e do diretório `docs/copywriting/`. Se já existirem conteúdos conflitantes, preserve e reporte diferenças; não silenciosamente substitua. Verifique links relativos.
2. Adicione ou atualize um bloco delimitado em `AGENTS.md` (idempotente, não duplicar). Ajuste caminhos conforme estrutura efetiva, sem mudar significado:

```markdown
<!-- PESCAOFERTA_COPY_GOVERNANCE:BEGIN -->
## Governança editorial Tô Liso — obrigatória

A identidade verbal e a copy comercial aprovada são protegidas. Antes de alterar UI, SEO, mensagens, notificações, conteúdo ou qualquer texto voltado ao consumidor, leia [docs/brand/01_BRAND_VOICE.md](docs/brand/01_BRAND_VOICE.md), [02_COPYWRITING_MASTER.md](docs/brand/02_COPYWRITING_MASTER.md), [03_ICP_PSICOLOGICO.md](docs/brand/03_ICP_PSICOLOGICO.md), [04_UX_WRITING.md](docs/brand/04_UX_WRITING.md), [05_COPY_GOVERNANCE.md](docs/brand/05_COPY_GOVERNANCE.md), [06_CAMPAIGNS_SWIPE_FILE.md](docs/brand/06_CAMPAIGNS_SWIPE_FILE.md) e [07_CONVERSION_EXPERIMENTS.md](docs/brand/07_CONVERSION_EXPERIMENTS.md).

O índice de superfícies está em [docs/copywriting/00_MAPA_DE_IMPLEMENTACAO.md](docs/copywriting/00_MAPA_DE_IMPLEMENTACAO.md). Leia o `COPY.md` e `PROMPT.md` da página correspondente antes de alterar texto. Preserve a redação, hierarquia e CTAs aprovados. O copybook é um banco de hipóteses, não autorização para substituir strings de controle. Não reescreva copy por iniciativa própria em refatorações, bugs, redesigns ou otimizações. Mudança semântica depende de aprovação explícita; registre desvios e evidência.

A verdade operacional prevalece para cada recurso: use copy e gates independentes para ofertas, cupons, créditos, links afiliados, canais, conta e suporte. Por decisão editorial da responsável em 04/12/2026, não renderize variantes DEMO/LIVE_EMPTY nem avisos de pré-lançamento ou ausência de ofertas. Os produtos simbólicos existentes podem aparecer na vitrine pública, sem rótulos de demonstração; não invente nem altere produtos, preços, descontos, datas, lojas ou URLs, e não os trate como prova de preço ou disponibilidade real. Cupons e créditos simbólicos permanecem fora da superfície pública; estados operacionais das demais funções continuam verdadeiros. LOADING e ERROR continuam distintos e acessíveis; não use fallback silencioso para encobrir erro. Nunca invente prova social, urgência, parceria ou funcionalidade; não habilite recursos para satisfazer copy. Preserve avisos materiais, acessibilidade, segurança, contratos, privacidade e políticas legais. Não altere negócio, banco ou autenticação em tarefa editorial. Em conflito, preserve comportamento seguro e registre no fluxo canônico. Valide os critérios em [docs/copywriting/04_QA_E_CRITERIOS_DE_ACEITE.md](docs/copywriting/04_QA_E_CRITERIOS_DE_ACEITE.md).
<!-- PESCAOFERTA_COPY_GOVERNANCE:END -->
```

3. Acrescente em `CLAUDE.md` (adaptador, não duplicar regras de arquitetura):

```markdown
<!-- PESCAOFERTA_COPY_ADAPTER:BEGIN -->
## Copy e identidade verbal

Siga o bloco de governança editorial de `AGENTS.md` e leia os sete documentos `docs/brand/` antes de qualquer alteração de texto ao público. Use o índice `docs/copywriting/00_MAPA_DE_IMPLEMENTACAO.md` e o par `COPY.md`/`PROMPT.md` da superfície. Não reescreva copy aprovada por iniciativa própria; respeite estados reais, critérios de aceite e a precedência de segurança e produto. Inclua a política editorial em instruções a subagentes que modifiquem textos.
<!-- PESCAOFERTA_COPY_ADAPTER:END -->
```

4. Não renomeie o cabeçalho do AGENTS se isso quebrar fluxo interno; pode propor atualização nominal depois de revisar. Não mexa em skills geradas; se alterar skills canônicas por necessidade autorizada, use os comandos de sync/check existentes.
5. Valide que os dois blocos existem uma única vez, links resolvem, políticas anteriores estão intactas e cada rota tem par de documentos. Apresente diff e teste de leitura em nova sessão se o ambiente oferecer; caso contrário registre que não foi testado. Não faça commit/push sem permissão.
