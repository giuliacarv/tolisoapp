# Slice 03 — Leitura pública

**Dependências:** conteúdo e SQL local aprovados; autorização específica para alteração remota; ambiente público configurado neste checkout.  
**Status:** BLOQUEADA por configuração e autorização.

## Seam

Supabase → leitura REST anônima `bun run catalog:check` → serviços de catálogo → rota pública existente.

## Aceite

- Consulta sem credencial secreta; nenhum segredo aparece no log.
- IDs públicos correspondem exatamente ao conteúdo aprovado.
- Produto/cupom só aparece se disponível, verificado recentemente e dentro da validade; destino abre a fonte/loja autorizada.
- Estado de catálogo vazio é válido e não usa fallback de mocks.
- Registrar contagem, IDs mínimos, origem e data, sem PII.

## Gate

Não declarar leitura pública com base em RLS habilitada ou query administrativa. A validação do checkout atual falhou por falta de `VITE_SUPABASE_*`; repita somente quando o usuário configurar o ambiente. Não aplicar SQL sem autorização independente.
