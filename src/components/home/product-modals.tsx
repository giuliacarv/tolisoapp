import { Suspense, lazy, useRef } from "react";

import type { ProductModalsState } from "@/hooks/use-product-modals";

/**
 * Code splitting por prioridade: os dois modais só entram no bundle quando o
 * usuário realmente abre um card. São ~2 chunks fora do critical path da home,
 * carregados sob interação (a rede já está ociosa nesse momento).
 */
const ProductDetailsModal = lazy(() =>
  import("./product-details-dialog").then((m) => ({ default: m.ProductDetailsModal })),
);

export interface ProductModalsProps {
  modals: ProductModalsState;
}

/**
 * Modal compartilhado de detalhes do produto, com saída direta para a loja.
 */
export function ProductModals({ modals }: ProductModalsProps) {
  const { selected, detailsOpen, detailsTrigger, setDetailsOpen } = modals;

  // Mantém o diálogo montado após a primeira abertura para preservar o fade do Radix.
  const everOpened = useRef(false);
  if (detailsOpen) everOpened.current = true;

  return (
    <Suspense fallback={null}>
      {everOpened.current ? (
        <ProductDetailsModal
          product={selected}
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
          returnFocusTo={detailsTrigger}
        />
      ) : null}
    </Suspense>
  );
}
