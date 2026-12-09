import { describe, expect, it } from "vitest";

import {
  GRID_MAX_CARD_WIDTH,
  autoColumns,
  effectiveDensity,
  maxFittingColumns,
  parseGridDensity,
  resolveColumns,
} from "@/lib/grid-density";

describe("grade de ofertas: densidade automática", () => {
  it("usa 2 colunas em celulares e 1 só quando mal cabe um card", () => {
    expect(autoColumns(343)).toBe(2);
    expect(autoColumns(280)).toBe(1);
  });

  it('cresce com o contêiner: 3 em notebook, 4 em monitor 27" Full HD, 5+ em 27" QHD ou maior', () => {
    expect(autoColumns(1000)).toBe(3);
    expect(autoColumns(1416)).toBe(4);
    expect(autoColumns(1990)).toBeGreaterThanOrEqual(5);
    expect(autoColumns(3000)).toBe(6);
  });

  it("nunca deixa um card passar da largura máxima, até o teto de colunas", () => {
    for (const width of [400, 800, 1200, 1700, 2100]) {
      const columns = autoColumns(width);
      const gap = width >= 640 ? 16 : 10;
      expect((width - gap * (columns - 1)) / columns).toBeLessThanOrEqual(GRID_MAX_CARD_WIDTH);
    }
  });
});

describe("grade de ofertas: escolha manual", () => {
  it("limita a escolha ao que cabe sem espremer o card", () => {
    expect(maxFittingColumns(343)).toBe(2);
    expect(resolveColumns(6, 343)).toBe(2);
    expect(effectiveDensity(5, 600)).toBe(3);
    expect(resolveColumns(4, 1400)).toBe(4);
  });

  it("valida o valor persistido", () => {
    expect(parseGridDensity("4")).toBe(4);
    expect(parseGridDensity("9")).toBe("auto");
    expect(parseGridDensity("lixo")).toBe("auto");
    expect(parseGridDensity(null)).toBe("auto");
  });
});
