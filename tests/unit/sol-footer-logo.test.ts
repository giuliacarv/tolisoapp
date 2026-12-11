import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { imageSize } from "image-size";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, className }: { children?: ReactNode; to?: string; className?: string }) =>
    createElement("a", { href: to, className }, children),
}));

import { brand } from "@/components/brand/assets";
import { SolFooter } from "@/components/home3/sol-footer";

describe("SolFooter logo oficial PescaOferta", () => {
  it("mantém src/assets/brand/logo-negativo.png (1024×529) e remove o SVG legado", () => {
    const brandDir = path.resolve(process.cwd(), "src/assets/brand");
    const pngPath = path.join(brandDir, "logo-negativo.png");
    const legacySvgPath = path.join(brandDir, "logo-negativo.svg");

    expect(existsSync(pngPath)).toBe(true);
    expect(existsSync(legacySvgPath)).toBe(false);

    const dimensions = imageSize(readFileSync(pngPath));
    expect(dimensions.type).toBe("png");
    expect(dimensions.width).toBe(1024);
    expect(dimensions.height).toBe(529);
  });

  it("renderiza o rodapé com a logotipo PNG oficial e sem texto alternativo legado", () => {
    const markup = renderToStaticMarkup(createElement(SolFooter));

    expect(brand.logoNegativo).toContain("logo-negativo.png");
    expect(markup).toContain('alt="PescaOferta"');
    expect(markup).toContain('width="1024"');
    expect(markup).toContain('height="529"');
    expect(markup).not.toContain('alt="tô liso."');
    expect(markup).not.toContain("logo-negativo.svg");

    const logoImgMatches = markup.match(/<img\b[^>]*logo-negativo\.png/g) ?? [];
    expect(logoImgMatches).toHaveLength(2);
  });
});
