import { expect, test } from "@playwright/test";

import { gotoStable } from "./utils/stabilize";

test.describe("Central de ajuda e FAQ (/ajuda e /faq)", () => {
  test("/faq redireciona para a Central de ajuda canônica (/ajuda)", async ({ page }) => {
    await page.goto("/faq");
    await expect(page).toHaveURL(/\/ajuda$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Como podemos ajudar?" }),
    ).toBeVisible();
  });

  test("/ajuda filtra por tema, expande todas, destaca busca e respeita atalhos de teclado", async ({
    page,
  }) => {
    const runtimeErrors: string[] = [];
    page.on("pageerror", (error) => runtimeErrors.push(error.message));

    await gotoStable(page, "/ajuda");
    await expect(page.locator('[data-faq-ready="true"]')).toBeVisible();

    // JSON-LD @graph (FAQPage + BreadcrumbList) válido presente no documento.
    const schemaText = await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent();
    expect(schemaText).toBeTruthy();
    const parsed = JSON.parse(schemaText ?? "{}") as {
      "@graph"?: Array<{ "@type"?: string; mainEntity?: unknown[] }>;
    };
    const faqNode = parsed["@graph"]?.find((node) => node["@type"] === "FAQPage");
    const breadcrumbNode = parsed["@graph"]?.find((node) => node["@type"] === "BreadcrumbList");
    expect(faqNode).toBeDefined();
    expect(breadcrumbNode).toBeDefined();
    expect(Array.isArray(faqNode?.mainEntity) && faqNode.mainEntity.length).toBeGreaterThanOrEqual(
      15,
    );

    // Atalho `/` foca a busca local; Escape limpa o termo.
    await page.keyboard.press("/");
    const search = page.getByLabel("Buscar nas perguntas frequentes");
    await expect(search).toBeFocused();

    await search.fill("credito");
    await expect(page.locator("#perguntas-frequentes ~ * mark, main mark").first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(search).toHaveValue("");

    // Filtrar por tema e expandir/recolher todas as respostas.
    const topics = page.getByRole("group", { name: "Explorar perguntas por tema" });
    await topics.getByRole("button", { name: /Créditos/ }).click();
    await expect(page.getByText("4 perguntas encontradas")).toBeVisible();

    await page.getByRole("button", { name: "Expandir todas" }).click();
    await expect(page.getByRole("button", { name: "Recolher todas" })).toBeVisible();
    await expect(page.getByText(/compra de créditos ainda está em breve/i)).toBeVisible();

    await page.getByRole("button", { name: "Recolher todas" }).click();
    await expect(page.getByRole("button", { name: "Expandir todas" })).toBeVisible();

    await page.getByRole("button", { name: "Limpar filtros" }).first().click();

    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
    expect(runtimeErrors).toEqual([]);
  });

  test("/ajuda#id abre automaticamente a resposta correspondente", async ({ page }) => {
    await gotoStable(page, "/ajuda#compras-vende");
    await expect(page.locator('[data-faq-ready="true"]')).toBeVisible();

    await expect(
      page.getByText(
        "Não. O pescapromo.com ajuda você a encontrar oportunidades; a venda, o pagamento, a entrega e o atendimento são responsabilidade da loja indicada.",
      ),
    ).toBeVisible();
  });

  test("dúvidas rápidas abrem a resposta completa e controles mantêm contraste AA", async ({
    page,
  }) => {
    await gotoStable(page, "/ajuda");
    await expect(page.locator('[data-faq-ready="true"]')).toBeVisible();

    await page.getByRole("button", { name: "Ler resposta completa" }).first().click();
    await expect(
      page.getByText(
        "Não. A loja define o preço, o estoque, o frete e as condições. Confira o total antes de comprar.",
      ),
    ).toBeVisible();

    const lowContrast = await page.evaluate(() => {
      const targets = Array.from(
        document.querySelectorAll<HTMLElement>(
          "main .tl-btn, main .tl-chip, main .hd-chip, main button[aria-pressed], main mark",
        ),
      ).filter(
        (element) =>
          element.textContent?.trim() &&
          element.checkVisibility() &&
          !element.matches(":disabled, [aria-disabled='true']"),
      );

      const context = document.createElement("canvas").getContext("2d");
      if (!context) throw new Error("Canvas 2D indisponível");

      const rgba = (color: string): [number, number, number, number] => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = Array.from(context.getImageData(0, 0, 1, 1).data).map((v) => v / 255);
        return [r, g, b, a];
      };

      const composite = (
        fg: [number, number, number, number],
        bg: [number, number, number, number],
      ): [number, number, number, number] => {
        const alpha = fg[3] + bg[3] * (1 - fg[3]);
        if (alpha === 0) return [0, 0, 0, 0];
        return [
          (fg[0] * fg[3] + bg[0] * bg[3] * (1 - fg[3])) / alpha,
          (fg[1] * fg[3] + bg[1] * bg[3] * (1 - fg[3])) / alpha,
          (fg[2] * fg[3] + bg[2] * bg[3] * (1 - fg[3])) / alpha,
          alpha,
        ];
      };

      const luminance = ([r, g, b]: [number, number, number, number]) => {
        const [lr, lg, lb] = [r, g, b].map((v) =>
          v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
        );
        return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
      };

      return targets
        .map((element) => {
          const ancestors: HTMLElement[] = [];
          let current: HTMLElement | null = element;
          while (current) {
            ancestors.push(current);
            if (current === document.documentElement) break;
            current = current.parentElement;
          }
          let bg = rgba("#fff");
          for (const ancestor of ancestors.reverse()) {
            bg = composite(rgba(getComputedStyle(ancestor).backgroundColor), bg);
          }
          const fg = composite(rgba(getComputedStyle(element).color), bg);
          const l1 = luminance(fg);
          const l2 = luminance(bg);
          const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          return { label: element.textContent?.trim() ?? element.tagName, ratio };
        })
        .filter((item) => item.ratio < 4.5);
    });

    expect(lowContrast).toEqual([]);
  });

  test("/contato leva diretamente a um tema filtrado em /ajuda sem formulário", async ({
    page,
  }) => {
    await gotoStable(page, "/contato");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Nosso atendimento ainda não está disponível por aqui.",
      }),
    ).toBeVisible();
    await expect(page.getByRole("main").locator("form")).toHaveCount(0);

    await page.getByRole("link", { name: /Abrir perguntas de Créditos/ }).click();
    await expect(page).toHaveURL(/\/ajuda\?categoria=/);
    await expect(page.locator('[data-faq-ready="true"]')).toBeVisible();
    await expect(page.getByText("4 perguntas encontradas")).toBeVisible();
  });
});
