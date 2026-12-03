# Slice 02 — Prévia local do catálogo

**Dependência:** item aprovado na Slice 01.  
**Status:** NÃO INICIADA.

## Seam

Manifesto aprovado → `validateCatalogManifest` → `scripts/catalog-sql.ts` / `bun run catalog:sql`. Toda regra já coberta pelo schema e domínio existente deve ser reutilizada.

## Verificação

- Passar o relógio de validação explicitamente em testes unitários existentes ou acrescentados apenas quando houver implementação autorizada.
- Validar modo `--publish`, datas, loja, preço, destinos, disponibilidade e URLs, além dos requisitos editoriais decididos na Slice 00.
- Gerar SQL para arquivo local de revisão; comparar e inspecionar apenas as linhas aprovadas.
- Confirmar que a ferramenta não executa SQL. Não usar fixture como conteúdo de catálogo.

## Aceite e gate

Prévia determinística e aprovada pelo responsável editorial. Qualquer mudança de schema, loja, host ou pipeline deve parar e abrir decisão própria. A autorização de conteúdo não é autorização de escrita remota.
