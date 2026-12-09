import { useCallback, useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";

import {
  effectiveDensity,
  gridGapFor,
  maxFittingColumns,
  parseGridDensity,
  resolveColumns,
  type GridDensity,
} from "@/lib/grid-density";
import { readString, subscribeToKey, writeString } from "@/lib/local-preferences";

/** Preferência de interface (sem dado pessoal): quantas colunas o visitante prefere. */
export const GRID_DENSITY_STORAGE_KEY = "pescaoferta_grid_density";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const subscribe = (listener: () => void) => subscribeToKey(GRID_DENSITY_STORAGE_KEY, listener);
const getSnapshot = () => readString(GRID_DENSITY_STORAGE_KEY) ?? "auto";
const getServerSnapshot = () => "auto";

/** Densidade escolhida, persistida e sincronizada entre componentes e abas. */
export function useGridDensityPreference() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const setDensity = useCallback(
    (next: GridDensity) => writeString(GRID_DENSITY_STORAGE_KEY, String(next)),
    [],
  );
  return [parseGridDensity(raw), setDensity] as const;
}

/**
 * Mede o contêiner e devolve colunas, espaçamento e opções válidas.
 * Antes da primeira medição (SSR/hidratação) `width` é 0 e vale o padrão seguro
 * de 2 colunas, igual ao servidor, evitando divergência de hidratação.
 */
export function useGridLayout(density: GridDensity) {
  // Callback ref: se o nó for recriado (hidratação, troca de rota), a medição reconecta.
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);

  useIsomorphicLayoutEffect(() => {
    if (!element) return;

    const measure = (next: number) =>
      setWidth((current) => (Math.abs(current - next) >= 1 ? next : current));
    const read = () => measure(Math.floor(element.getBoundingClientRect().width));

    read();
    // O resize da janela cobre navegadores sem ResizeObserver e abas em segundo plano.
    window.addEventListener("resize", read);

    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver((entries) => measure(Math.floor(entries[0]?.contentRect.width ?? 0)));
    observer?.observe(element);

    return () => {
      window.removeEventListener("resize", read);
      observer?.disconnect();
    };
  }, [element]);

  const gap = gridGapFor(width);

  return {
    ref: setElement,
    width,
    gap,
    columns: resolveColumns(density, width),
    maxColumns: maxFittingColumns(width, gap),
    active: effectiveDensity(density, width),
  };
}
