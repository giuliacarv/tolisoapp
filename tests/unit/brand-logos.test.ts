import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { imageSize } from "image-size";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, className }: { children?: ReactNode; to?: string; className?: string }) =>
    createElement("a", { href: to, className }, children),
  useNavigate: () => vi.fn(),
  useRouter: () => ({ history: { back: vi.fn() } }),
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string; search: Record<string, unknown> } }) => unknown;
  }) => select({ location: { pathname: "/", search: {} } }),
}));
vi.mock("@/components/brand/redeem-context", () => ({
  useRedeem: () => ({ openSignUp: vi.fn() }),
}));
vi.mock("@/hooks/use-account", () => ({
  useAccount: () => ({ data: { configured: false, user: null }, isPending: false }),
}));
vi.mock("@/hooks/use-async-resource", () => ({
  useResource: () => ({ data: [], isPending: false, error: null }),
}));
vi.mock("@/hooks/use-favorites", () => ({
  useFavorites: () => ({ count: 0, isPending: false, error: null }),
}));
vi.mock("@/hooks/use-hydrated", () => ({
  useHydrated: () => true,
}));
vi.mock("@/hooks/use-wallet", () => ({
  useWallet: () => ({ signedIn: false, balance: 0, totalAvailable: 150 }),
}));

import { brand } from "@/components/brand/assets";
import { GlobalHeader } from "@/components/home3/global-navigation";
import { SolFooter } from "@/components/home3/sol-footer";

describe("Logotipos oficiais PescaOferta (cabeçalho e rodapé)", () => {
  it("mantém os PNGs oficiais (logo.png 300×55 e logo-negativo.png 1024×529) e remove os SVGs legados", () => {
    const brandDir = path.resolve(process.cwd(), "src/assets/brand");
    const cases = [
      { png: "logo.png", legacySvg: "logo.svg", width: 300, height: 55 },
      { png: "logo-negativo.png", legacySvg: "logo-negativo.svg", width: 1024, height: 529 },
    ] as const;

    for (const item of cases) {
      const pngPath = path.join(brandDir, item.png);
      const legacySvgPath = path.join(brandDir, item.legacySvg);

      expect(existsSync(pngPath)).toBe(true);
      expect(existsSync(legacySvgPath)).toBe(false);

      const dimensions = imageSize(readFileSync(pngPath));
      expect(dimensions.type).toBe("png");
      expect(dimensions.width).toBe(item.width);
      expect(dimensions.height).toBe(item.height);
    }
  });

  it("renderiza o cabeçalho com a logotipo horizontal PNG oficial em desktop e mobile", () => {
    const markup = renderToStaticMarkup(createElement(GlobalHeader));

    expect(brand.logo).toContain("logo.png");
    expect(markup).toContain('alt="PescaOferta"');
    expect(markup).toContain('width="300"');
    expect(markup).toContain('height="55"');
    expect(markup).not.toContain('alt="tô liso."');
    expect(markup).not.toContain("logo.svg");

    const logoImgMatches = markup.match(/<img\b[^>]*logo\.png/g) ?? [];
    expect(logoImgMatches).toHaveLength(2);
  });

  it("renderiza o rodapé com a logotipo negativa PNG oficial e sem texto alternativo legado", () => {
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
