import { expect, test } from "@playwright/test";

import { gotoStable } from "./utils/stabilize";

const SOLARIS_ROUTES = [
  "/",
  "/ofertas",
  "/cupons",
  "/favoritos",
  "/creditos",
  "/como-funciona",
  "/sobre-nos",
  "/ajuda",
  "/contato",
  "/termos",
  "/privacidade",
  "/cookies",
  "/afiliados",
  "/entrar",
  "/criar-conta",
  "/recuperar-senha",
  "/design-system",
] as const;

const CONTRAST_ROUTES = [
  "/",
  "/ofertas",
  "/entrar",
  "/termos",
  "/design-system",
  "/contato",
  "/sobre-nos",
  "/ofertas/fone-bluetooth-anc-pro-5",
  "/cupons/amazon-10-off-itens-selecionados",
  "/pagina-inexistente",
] as const;

/**
 * Garante que todas as páginas da aplicação compartilhem a mesma identidade
 * visual Solaris (sem temas legados, erros de runtime ou overflow horizontal),
 * além de validar interações-chave de busca, ajuda e rotas sem funções indisponíveis.
 */
test.describe("consistência do design system Solaris", () => {
  for (const route of ["/", "/ofertas", "/entrar"] as const) {
    test(`o primeiro Tab alcança o link de salto em ${route}`, async ({ page }) => {
      await gotoStable(page, route);

      if (route === "/entrar") {
        const acceptRequiredCookies = page.getByRole("button", { name: "Aceitar necessários" });
        if (await acceptRequiredCookies.isVisible()) {
          await acceptRequiredCookies.click();
          await gotoStable(page, route);
        }
      }

      const skipLink = page.getByRole("link", { name: "Pular para o conteúdo principal" });
      await expect(skipLink).toHaveAttribute("href", "#page-main");
      await page.keyboard.press("Tab");
      await expect(skipLink).toBeFocused();
      await expect(skipLink).toBeInViewport();

      const targetId = (await skipLink.getAttribute("href"))?.slice(1);
      expect(targetId).toBeTruthy();
      await page.keyboard.press("Enter");
      await expect(page.locator(`#${targetId}`)).toBeFocused();
    });
  }

  test("texto de erro mantém contraste AA em fundo e cartão", async ({ page }) => {
    await gotoStable(page, "/");

    const contrast = await page.evaluate(() => {
      const theme = document.querySelector<HTMLElement>(".theme-solaris");
      if (!theme) throw new Error("Tema Solaris não encontrado");

      const styles = getComputedStyle(theme);
      const foreground = styles.getPropertyValue("--destructive").trim();
      const backgrounds = [
        styles.getPropertyValue("--background").trim(),
        styles.getPropertyValue("--card").trim(),
      ];
      const context = document.createElement("canvas").getContext("2d");
      if (!context) throw new Error("Canvas 2D indisponível para medir cores");

      const luminance = (color: string) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const [red, green, blue] = Array.from(context.getImageData(0, 0, 1, 1).data)
          .slice(0, 3)
          .map((value) => value / 255)
          .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      };

      return backgrounds.map((background) => {
        const foregroundLuminance = luminance(foreground);
        const backgroundLuminance = luminance(background);
        return (
          (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
          (Math.min(foregroundLuminance, backgroundLuminance) + 0.05)
        );
      });
    });

    expect(contrast[0]).toBeGreaterThanOrEqual(4.5);
    expect(contrast[1]).toBeGreaterThanOrEqual(4.5);
  });

  test("rótulos e selos visíveis mantêm contraste AA", async ({ page }) => {
    for (const route of CONTRAST_ROUTES) {
      await gotoStable(page, route);

      const contrast = await page.evaluate(() => {
        const targets = Array.from(
          document.querySelectorAll<HTMLElement>(
            '[data-sol-overline], [class*="bg-primary/10"], .tl-btn, .tl-chip, .hd-chip, .hd-link, .cr-pill, .bnav a, nav[aria-label="Acesso à conta"] a, button[type="submit"]',
          ),
        ).filter(
          (element) =>
            element.textContent?.trim() &&
            element.checkVisibility() &&
            !element.matches(":disabled, [aria-disabled='true']"),
        );
        const context = document.createElement("canvas").getContext("2d");
        if (!context) throw new Error("Canvas 2D indisponível para medir cores");

        const rgba = (color: string): [number, number, number, number] => {
          context.clearRect(0, 0, 1, 1);
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
          const [red, green, blue, alpha] = Array.from(context.getImageData(0, 0, 1, 1).data).map(
            (value) => value / 255,
          );
          return [red, green, blue, alpha];
        };

        const composite = (
          foreground: [number, number, number, number],
          background: [number, number, number, number],
        ): [number, number, number, number] => {
          const alpha = foreground[3] + background[3] * (1 - foreground[3]);
          if (alpha === 0) return [0, 0, 0, 0];
          return [
            (foreground[0] * foreground[3] + background[0] * background[3] * (1 - foreground[3])) /
              alpha,
            (foreground[1] * foreground[3] + background[1] * background[3] * (1 - foreground[3])) /
              alpha,
            (foreground[2] * foreground[3] + background[2] * background[3] * (1 - foreground[3])) /
              alpha,
            alpha,
          ];
        };

        const luminance = ([red, green, blue]: [number, number, number, number]) => {
          const linear = [red, green, blue].map((value) =>
            value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
          );
          return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
        };

        return targets.map((element) => {
          const ancestors: HTMLElement[] = [];
          let current: HTMLElement | null = element;
          while (current) {
            ancestors.push(current);
            if (current === document.documentElement) break;
            current = current.parentElement;
          }

          let background = rgba("#fff");
          for (const ancestor of ancestors.reverse()) {
            background = composite(rgba(getComputedStyle(ancestor).backgroundColor), background);
          }

          const foreground = composite(rgba(getComputedStyle(element).color), background);
          const foregroundLuminance = luminance(foreground);
          const backgroundLuminance = luminance(background);
          return {
            label: element.textContent?.trim() ?? element.tagName,
            ratio:
              (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
              (Math.min(foregroundLuminance, backgroundLuminance) + 0.05),
          };
        });
      });

      expect(contrast.length).toBeGreaterThan(0);
      expect(contrast.filter(({ ratio }) => ratio < 4.5)).toEqual([]);
    }
  });

  test("cabeçalho não apresenta atalho para créditos indisponíveis", async ({ page }) => {
    await gotoStable(page, "/");

    const menuToggle = page.getByRole("button", { name: "Abrir menu" });
    if (await menuToggle.isVisible()) await menuToggle.click();

    await expect(page.locator('header a[href="/creditos"]')).toHaveCount(0);
  });

  test("formulários não apontam para descrições ARIA inexistentes", async ({ page }) => {
    for (const route of ["/contato", "/entrar", "/criar-conta", "/recuperar-senha"]) {
      await gotoStable(page, route);

      const missingReferences = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLElement>("[aria-describedby]")).flatMap(
          (element) =>
            (element.getAttribute("aria-describedby") ?? "")
              .split(/\s+/)
              .filter(Boolean)
              .filter((id) => !document.getElementById(id))
              .map((id) => ({ id, element: element.tagName.toLowerCase() })),
        ),
      );

      expect(missingReferences).toEqual([]);
    }
  });

  for (const route of SOLARIS_ROUTES) {
    test(`${route} renderiza no tema Solaris sem erros nem overflow`, async ({ page }) => {
      const runtimeErrors: string[] = [];
      page.on("pageerror", (error) => runtimeErrors.push(error.message));

      await gotoStable(page, route);

      await expect(page.locator(".theme-solaris").filter({ visible: true }).first()).toBeVisible();
      // Telas de conta desenham o próprio topo no celular.
      await expect(page.getByTestId("global-header")).toHaveCount(1);
      await expect(page.locator("footer").first()).toBeVisible();

      const legacyCount = await page
        .locator(".theme-obsidian, .theme-vivid, .noir-band, .gilded-frame")
        .count();
      expect(legacyCount).toBe(0);

      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
      expect(runtimeErrors).toEqual([]);
    });
  }

  test("home preserva produtos expirados sem anunciá-los como disponíveis", async ({ page }) => {
    await gotoStable(page, "/");

    const categories = page.locator("#sol-categorias");
    await expect(categories.getByRole("heading", { name: "Garimpe por categoria" })).toBeVisible();
    await expect(categories.getByText("Exemplo", { exact: true })).toHaveCount(0);
    await expect(categories.getByText(/^\d+ ofertas?$/)).toHaveCount(0);
    // Ignora as cópias inertes do carrossel infinito e a grade oculta do outro breakpoint.
    const productCards = page.locator("#sol-ofertas article:not([inert] article):visible");
    if (process.env.PW_LIVE_BACKEND !== "1") {
      await expect(categories.locator('a[href^="/ofertas?q="]')).toHaveCount(6);
      const cardCount = await productCards.count();
      expect(cardCount).toBeGreaterThanOrEqual(4);
      await expect(
        productCards
          .locator("button[disabled]")
          .filter({ hasText: /Oferta expirada|Indisponível/ }),
      ).toHaveCount(cardCount);
      await expect(page.locator("#sol-ofertas [role=status]")).toHaveCount(0);
    }

    await expect(page.getByRole("region", { name: "Exemplos de lojas" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Lojas cadastradas no catálogo" })).toHaveCount(
      0,
    );
  });

  test("detalhe mostra o produto expirado sem copy de demonstração nem CTA ativo", async ({
    page,
  }) => {
    await gotoStable(page, "/ofertas/fone-bluetooth-anc-pro-5");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Fone Bluetooth com cancelamento de ruído ANC Pro 5",
      }),
    ).toBeVisible();
    const mainOffer = page.locator("main article").first();
    await expect(mainOffer.getByText("Oferta expirada", { exact: true }).first()).toBeVisible();
    await expect(mainOffer.getByRole("button", { name: "Oferta expirada" })).toBeDisabled();
    await expect(page.getByText(/demonstrativa|demonstrativos|produtos ilustrativos/i)).toHaveCount(
      0,
    );
  });

  for (const legacyPath of ["/homepage2", "/homepage3"] as const) {
    test(`${legacyPath} redireciona para a home Solaris (/)`, async ({ page }) => {
      await page.goto(legacyPath);
      await expect(page).toHaveURL(/\/$/);
      await expect(page.locator(".theme-solaris").first()).toBeVisible();
    });
  }

  test("/ajuda filtra perguntas por texto e limpa filtros", async ({ page }) => {
    await gotoStable(page, "/ajuda");
    await expect(
      page.getByText("Nosso atendimento ainda não está disponível por aqui."),
    ).toBeVisible();

    const search = page.getByLabel("Buscar nas perguntas frequentes");
    await search.fill("Como criar uma conta");
    await page.getByRole("button", { name: "Como criar uma conta no PescaOferta?" }).click();
    await expect(
      page.getByText(
        "Informe seus dados no formulário de cadastro e confirme seu e-mail. A disponibilidade do cadastro e os próximos passos aparecem no próprio fluxo.",
      ),
    ).toBeVisible();

    await search.fill("nao-existe-termo-xyz");
    await expect(page.getByText("Não encontramos uma resposta para essa busca.")).toBeVisible();

    await page.getByRole("button", { name: "Limpar filtros" }).first().click();
    await expect(page.getByText("Não encontramos uma resposta para essa busca.")).toHaveCount(0);
  });

  test("/creditos redireciona sem exibir um simulador", async ({ page }) => {
    await gotoStable(page, "/creditos");

    expect(new URL(page.url()).pathname).toBe("/");
    await expect(page.getByText(/créditos.*demo/i)).toHaveCount(0);
    await expect(page.locator('section[aria-labelledby="simulador"]')).toHaveCount(0);
  });

  test("/contato informa o canal disponível e direciona à ajuda", async ({ page }) => {
    await gotoStable(page, "/contato");

    await expect(
      page.getByRole("heading", { name: "Nosso atendimento ainda não está disponível por aqui." }),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByRole("link", { name: "Ver perguntas frequentes" }),
    ).toHaveAttribute("href", "/ajuda");
    await expect(page.getByRole("main").locator("form")).toHaveCount(0);
  });

  test("/sobre-nos é acessível pelo rodapé e exibe o manifesto aprovado com links reais", async ({
    page,
  }, testInfo) => {
    await gotoStable(page, "/");

    const footer = page.locator("footer").first();
    if (testInfo.project.name === "mobile") {
      await footer.locator("summary", { hasText: "O clube" }).click();
    }
    await footer.getByRole("link", { name: "Sobre nós" }).click();

    await expect(page).toHaveURL(/\/sobre-nos$/);
    await expect(page).toHaveTitle(/Sobre nós/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/sobre-nos$/);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
    const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
    expect(jsonLd).toContain('"AboutPage"');
    expect(jsonLd).toContain('"BreadcrumbList"');

    const main = page.getByRole("main");
    await expect(
      main.getByRole("heading", { level: 1, name: "Nascemos porque pagar caro já deu." }),
    ).toBeVisible();
    await expect(
      main.getByRole("heading", { level: 2, name: "A vida já é cara demais." }),
    ).toBeVisible();
    await expect(
      main.getByText(
        "Estamos construindo uma comunidade de pessoas de verdade, procurando oportunidades para outras pessoas de verdade.",
      ),
    ).toBeVisible();
    await expect(
      main.getByText(
        "Nossa proposta é garimpar ofertas, encontrar cupons, analisar condições e compartilhar achados para que você tenha mais informação na hora de comprar.",
      ),
    ).toBeVisible();
    await expect(
      main.getByRole("heading", {
        level: 2,
        name: "Todo mundo fica liso. Só não precisa pagar caro.",
      }),
    ).toBeVisible();
    await expect(main.getByRole("link", { name: "Encontrar meu próximo achado" })).toHaveAttribute(
      "href",
      "/ofertas",
    );
    await expect(main.getByRole("link", { name: "Conhecer o Clube" })).toHaveAttribute(
      "href",
      "/como-funciona",
    );
    await expect(
      main.getByText(/demonstração|demonstrativ|pré-lançamento|EconomizAI/i),
    ).toHaveCount(0);
  });
});
