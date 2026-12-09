/**
 * DENSIDADE DA GRADE DE OFERTAS
 * ---------------------------------------------------------------------------
 * Regra de UX: o número de colunas nunca é fixo por breakpoint. Ele nasce da
 * largura REAL do contêiner e de uma largura máxima por card, então o card
 * mantém proporção confortável em qualquer tela (celular, notebook, monitor de
 * 27" ou ultrawide) e a grade ganha colunas conforme o espaço cresce.
 *
 *   automático = ceil((largura + gap) / (largura máx. do card + gap))
 *
 * O usuário pode escolher manualmente de 1 a 6 colunas; a escolha é limitada ao
 * que cabe sem espremer o card abaixo da largura mínima legível.
 */

/** Largura máxima desejada de um card (px). Define quando entra uma nova coluna. */
export const GRID_MAX_CARD_WIDTH = 380;
/** Menor largura em que o card continua legível (px). Limita as escolhas manuais. */
export const GRID_MIN_CARD_WIDTH = 150;
/** Teto de colunas oferecido (monitores muito largos). */
export const GRID_MAX_COLUMNS = 6;
/** Contêineres a partir desta largura (px) usam espaçamento amplo. */
const GRID_WIDE_THRESHOLD = 640;

export const GRID_GAP_COMPACT = 10;
export const GRID_GAP_WIDE = 16;

export type GridColumns = 1 | 2 | 3 | 4 | 5 | 6;
export type GridDensity = "auto" | GridColumns;

export const GRID_COLUMN_CHOICES: readonly GridColumns[] = [1, 2, 3, 4, 5, 6];

export function parseGridDensity(raw: string | null | undefined): GridDensity {
  if (!raw || raw === "auto") return "auto";
  const value = Number(raw);
  return GRID_COLUMN_CHOICES.find((choice) => choice === value) ?? "auto";
}

export function gridGapFor(width: number): number {
  return width >= GRID_WIDE_THRESHOLD ? GRID_GAP_WIDE : GRID_GAP_COMPACT;
}

/** Maior número de colunas que cabe sem passar da largura mínima do card. */
export function maxFittingColumns(width: number, gap = gridGapFor(width)): number {
  if (width <= 0) return 2;
  const fit = Math.floor((width + gap) / (GRID_MIN_CARD_WIDTH + gap));
  return Math.min(GRID_MAX_COLUMNS, Math.max(1, fit));
}

/** Colunas do modo automático: a menor quantidade que mantém cada card ≤ largura máxima. */
export function autoColumns(width: number, gap = gridGapFor(width)): number {
  if (width <= 0) return 2;
  const ideal = Math.ceil((width + gap) / (GRID_MAX_CARD_WIDTH + gap));
  // Em telas estreitas preferimos 2 colunas a 1 card gigante (padrão de vitrine mobile).
  const floor = Math.min(2, maxFittingColumns(width, gap));
  return Math.min(GRID_MAX_COLUMNS, Math.max(floor, ideal));
}

/** Colunas efetivas para a preferência atual, respeitando o espaço disponível. */
export function resolveColumns(density: GridDensity, width: number): number {
  if (density === "auto") return autoColumns(width);
  return Math.min(density, maxFittingColumns(width));
}

/** Preferência efetivamente ativa (uma escolha maior que o espaço é rebaixada). */
export function effectiveDensity(density: GridDensity, width: number): GridDensity {
  if (density === "auto") return "auto";
  return Math.min(density, maxFittingColumns(width)) as GridColumns;
}
