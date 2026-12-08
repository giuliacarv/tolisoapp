import * as Dialog from "@radix-ui/react-dialog";
/**
 * SELETOR DE REAPROVEITAMENTO DE PRODUTO CANÔNICO
 * ---------------------------------------------------------------------------
 * Permite vincular um rascunho de oferta a um produto base já cadastrado,
 * reaproveitando nome, marca, modelo, descrição, categoria e imagens autorizadas
 * SEM copiar preços ou prazos de ofertas antigas.
 */

import { useMemo, useState } from "react";
import { Box, Check, Search, X } from "lucide-react";

import type { CanonicalProductRecord } from "@/domain/admin/types";

interface ProductReusePickerProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly products: readonly CanonicalProductRecord[];
  readonly selectedProductId: string | null;
  readonly onSelect: (product: CanonicalProductRecord) => void;
}

export function ProductReusePicker({
  open,
  onClose,
  products,
  selectedProductId,
  onSelect,
}: ProductReusePickerProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.canonicalName.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.model.toLowerCase().includes(q) ||
        (p.gtinEan ?? "").toLowerCase().includes(q),
    );
  }, [products, query]);

  if (!open) return null;

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-[2px]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="theme-solaris admin-pro fixed left-1/2 top-1/2 z-50 flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <Dialog.Title className="text-base font-semibold text-foreground">
                Reaproveitar produto base existente
              </Dialog.Title>
              <p className="text-xs text-muted-foreground">
                Reaproveita dados fixos do produto. Preço, loja, link e validade continuam
                exclusivos desta oferta.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar seletor"
              className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-secondary"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          <div className="border-b border-border p-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nome, marca, modelo ou EAN/GTIN…"
                className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm text-foreground"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {filtered.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                Nenhum produto base encontrado. Ao salvar ou publicar sua oferta, você pode criar um
                produto base reutilizável automaticamente.
              </div>
            ) : (
              <ul className="space-y-2">
                {filtered.map((product) => {
                  const selected = product.id === selectedProductId;
                  return (
                    <li key={product.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(product);
                          onClose();
                        }}
                        className="flex w-full items-center gap-3 rounded-lg border border-border bg-background p-3 text-left transition-colors hover:bg-secondary/70"
                      >
                        {product.baseImageUrl ? (
                          <img
                            src={product.baseImageUrl}
                            alt=""
                            className="size-12 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground">
                            <Box className="size-5" aria-hidden />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {product.canonicalName}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {[product.brand, product.model, product.productType]
                              .filter(Boolean)
                              .join(" · ")}{" "}
                            · {product.linkedOfferCount} oferta(s) vinculada(s)
                          </p>
                        </div>
                        {selected ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-saving/12 px-2.5 py-1 text-xs font-semibold text-saving">
                            <Check className="size-3.5" aria-hidden />
                            Vinculado
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-primary">Usar</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
