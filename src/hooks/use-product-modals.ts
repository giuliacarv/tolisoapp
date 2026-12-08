import { useCallback, useState } from "react";

import type { Product } from "@/types";
import { useRegisterRecentlyViewed } from "@/hooks/use-recently-viewed";

export interface ProductModalsState {
  selected: Product | null;
  detailsOpen: boolean;
  detailsTrigger: HTMLElement | null;
  setDetailsOpen: (open: boolean) => void;
  /** Abre o modal de detalhes do produto. */
  openDetails: (product: Product, trigger?: HTMLElement) => void;
}

/**
 * Centraliza a seleção de produto e a abertura dos detalhes.
 * Compartilhado pelas seções de destaque e de descoberta (evita duplicação).
 */
export function useProductModals(): ProductModalsState {
  const [selected, setSelected] = useState<Product | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsTrigger, setDetailsTrigger] = useState<HTMLElement | null>(null);
  useRegisterRecentlyViewed(detailsOpen ? selected?.id : undefined);

  const openDetails = useCallback((product: Product, trigger?: HTMLElement) => {
    setSelected(product);
    setDetailsTrigger(trigger ?? null);
    setDetailsOpen(true);
  }, []);

  return {
    selected,
    detailsOpen,
    detailsTrigger,
    setDetailsOpen,
    openDetails,
  };
}
