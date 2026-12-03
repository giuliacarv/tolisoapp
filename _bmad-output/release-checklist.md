# Checklist de lançamento

Use este documento como gate. Cada item precisa de evidência registrada; pendência não vira aprovado por inferência.

## Produto e conteúdo

- [ ] Escopo REQ-* e critérios do PRD confirmados pelo responsável.
- [ ] Fonte, autorização, preço, validade, disponibilidade, loja e destino conferidos para cada item.
- [x] Cupons são opcionais no lançamento (DEC-012).
- [ ] Estados vazios e funcionalidades demonstrativas estão claros.
- [ ] Nenhuma afirmação de crédito, pagamento, resgate, IA, comparação ou parceria sem operação comprovada.

## Contas e privacidade

- [ ] Cadastro → e-mail entregue → confirmação → login → refresh → logout verificado com conta controlada.
- [ ] Recuperação e redefinição verificadas; sessão/callbacks permanecem limpos.
- [ ] Perfil, favoritos, histórico e limite de 12 verificados em dois usuários/navegadores.
- [ ] Policies, RLS, grants, funções e cache revistos; nenhuma alteração remota sem autorização.
- [ ] Termos/Privacidade/Cookies revisados pelo responsável competente; sem declaração de aprovação jurídica pelo agente.

## Hospedagem

- [ ] Projeto Netlify ligado à conta autorizada app1@grupometha.com.br.
- [ ] Domínio, HTTPS, URL pública, variáveis de ambiente e callbacks Supabase revisados sem imprimir valores.
- [ ] Build SSR e headers de sessão/cache verificados na origem final.
- [ ] Smoke tests de rotas, catálogo, Auth e contas aprovados.
- [ ] Rollback simples e responsável pela operação registrados.

## Qualidade

- [ ] TypeScript, lint, Vitest, build e Playwright aplicáveis aprovados na branch exata do release.
- [ ] Catálogo REST público conferido com configuração pública, resultado e contagens registrados.
- [ ] Nenhuma falha P0 aberta; falhas visuais e baselines têm causa/decisão explicitada.
- [ ] Instruções de operação editorial, expiração e retirada de item publicadas.
- [ ] A árvore Git foi revisada e todas as alterações são conhecidas.

Estado atual: NÃO PRONTO. ECO-P0-01 a ECO-P0-04 continuam abertos/bloqueados. A lista precisa ser reavaliada com evidências novas antes de qualquer publicação.
