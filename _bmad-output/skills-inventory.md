# Inventário de skills e ferramentas de engenharia

Atualizado em 02/12/2026. A fonte canônica de skills do repositório é `.agents/skills/`; o espelho Claude Code em `.claude/skills/` é gerado pelo script do projeto. Não há instalação de dependência npm para estas skills.

## Instalações e uso

| Conjunto | Origem e versão fixada | Licença | Papel no fluxo | Caminho |
| --- | --- | --- | --- | --- |
| BMAD Core Tools + Method | BMad Method v7.1.0; setup oficial, commit `6f79ae327c59d65be3ee502c0fd0fd625caa7978` | MIT, aviso em `third-party-notices/BMAD-METHOD-MIT.txt` | Descoberta, análise, arquitetura, produto, UX, implementação e QA; contexto do projeto fica em `_bmad-output/` | `.agents/skills/bmad*`, `.agents/skills/bmod-*`, `_bmad/` |
| DZHNG Skills | `dzhng/skills`, commit `c363ed386ec75756d6cbd0a3d0d9e8d4427f3a5a`, closure oficial instalada | MIT, aviso em `third-party-notices/dzhng-skills-MIT.txt` | Specs, implementação, testes, documentação, revisão e auditorias focadas | `.agents/skills/{write-spec,implement-spec,write-tests,write-docs,code-review,audit-decisions,audit-tests,audit-performance,refactor-change,find-overengineering,find-state-machines,handoff-spec,close-spec,compare-screenshots,design-with-images,eli5,preview-shots,review,screenshot-critique}` |
| Superpowers | `obra/superpowers`, Release v7.0.2, commit `22f0b463e7a5e579904dd6211a520321035526f7` | MIT, aviso em `third-party-notices/superpowers-MIT.txt` | Debugging sistemático, TDD e verificação antes de concluir | `.agents/skills/{systematic-debugging,test-driven-development,verification-before-completion}` |
| OpenAI Security Best Practices | `openai/skills`, commit `49f948faa9258a0c61caceaf225e179651397431`, skill `security-best-practices` | Apache-2.0, cópia de licença em `.agents/skills/security-best-practices/LICENSE.txt` | Revisão de segurança React/TypeScript no cliente e checklist geral de frontend; backend Supabase segue as policies e recomendações Postgres existentes | `.agents/skills/security-best-practices/` |
| pescaoferta.com Engineering | Conteúdo local do projeto, sem pacote externo | Projeto | Roteia ONBOARD, STATUS, AUDIT, PLAN, BUILD, FIX, TEST, REVIEW, RELEASE, RESUME, AUTOPILOT, HANDOFF e SELF-AUDIT; impõe limites de publicação e retomada | `.agents/skills/pescaoferta-engineering/` |

Os bundles DZHNG e Superpowers foram copiados integralmente, incluindo referências e scripts. A instalação oficial DZHNG foi executada em diretório temporário com pastas reais precriadas porque o ambiente Windows recusou symlinks; nenhum conteúdo foi reduzido a apenas `SKILL.md`. `compare-screenshots` também contém `pixelmatch` (ISC) e `pngjs` (MIT), com licenças preservadas em seus diretórios de vendor e listadas em `third-party-notices/README.md`.

## Skills existentes preservadas

Skills já presentes nesta árvore antes da missão foram mantidas, sem atualizar conteúdo de origem desconhecida: `frontend-app-builder`, `frontend-testing-debugging`, `grill-me`, `programming`, `vercel-connect` e `webapp-testing`. A procedência e versão não estão registradas nos metadados locais. `vercel-connect` não é acionada: a hospedagem adotada é Netlify.

## Ferramentas avaliadas e não adicionadas

| Opção | Decisão | Razão contextual |
| --- | --- | --- |
| Ralphy | Não instalado | Loop autônomo pode rodar sem limite e habilita auto-commit por padrão; repete DZHNG e conflita com as regras deste repositório. |
| BMAD Loop | Não instalado | Está em beta e repete o loop de implementação/verificação; commits automáticos e suporte Windows experimental não se ajustam ao fluxo atual. |
| GStack | Não instalado | Redundância com review, QA e navegador já cobertos por skills locais e Playwright; adicionaria toolchain/browser sem necessidade confirmada. |
| Playwright CLI | Não instalado | O projeto já tem `@playwright/test`, Playwright configurado e `webapp-testing`; o CLI separado não acrescenta um gate necessário. |
| Impeccable | Não instalado | Não há defeito visual novo comprovado que justifique ampliar a superfície de redesign; Solaris e os checks visuais existentes continuam donos. |
| OpenAI Netlify Deploy | Não instalado | A equipe Netlify autorizada e o site foram encontrados; a integração disponível expõe consultas, sem ação de deploy, e a CLI não está instalada. A skill separada não é necessária para desenvolvimento local. |
| Variantes DZHNG com `goal`, Codex específico ou refactor amplo | Não instaladas | Dependem de harness específico, duplicam skills selecionadas ou ampliam escopo além de uma mudança revisável. BMAD cobre elicitação e planejamento. |

Nenhuma decisão de ferramenta instala browser, modelo, extensão, permissão de escrita ou integração remota. A missão não habilita commit, push, deploy, migração ou loop sem limite.

## Descoberta por harness

- Codex e Antigravity: usar `.agents/skills/` e instruções de `AGENTS.md`.
- Claude Code: usar `CLAUDE.md` e `.claude/skills/`; sincronizar cópias com `bun run sync:agent-skills` e verificar hashes com `bun run check:agent-skills`.
- Windows: espelho por cópia rastreada, sem symlinks. `.agents/skills/` permanece a única fonte editável.
- Estado runtime: o arquivo de skill é descobrível por estrutura e documentação, mas esta execução não iniciou novas sessões Claude ou Antigravity. Compatibilidade de runtime desses harnesses segue configurada, não validada.

## Fontes primárias

- [BMAD Method — instalação oficial](https://docs.bmad-method.org/start/install-bmad/) e [licença](https://github.com/bmad-code-org/BMAD-METHOD/blob/main/LICENSE).
- [DZHNG Skills](https://github.com/dzhng/skills).
- [Superpowers](https://github.com/obra/superpowers).
- [OpenAI Skills](https://github.com/openai/skills).
- [Codex — skills](https://developers.openai.com/codex/skills), [Claude Code — skills](https://code.claude.com/docs/en/skills) e [Antigravity — skills](https://antigravity.google/docs/skills).
