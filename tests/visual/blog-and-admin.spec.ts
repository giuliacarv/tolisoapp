import { expect, test } from "@playwright/test";

import { gotoInteractive, gotoStable } from "./utils/stabilize";

test.describe("Blog público (/blog) e gestão editorial (/admin/blog)", () => {
  test.beforeEach(async ({ page, baseURL }) => {
    await page.context().addCookies([
      {
        name: "toliso_local_admin_role",
        value: "owner",
        url: baseURL ?? "http://127.0.0.1:8080",
      },
    ]);
  });

  test("exibe estado vazio editorial em /blog e 404 amigável para slug inexistente", async ({
    page,
  }) => {
    await gotoStable(page, "/blog");
    await expect(
      page.getByRole("heading", {
        name: "O Manual de quem não gosta de jogar dinheiro fora.",
        level: 1,
      }),
    ).toBeVisible();

    await gotoStable(page, "/blog/artigo-que-nao-existe-teste");
    await expect(
      page.getByRole("heading", { name: "Não encontramos esse conteúdo.", level: 1 }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Voltar ao Manual do Liso" })).toBeVisible();
  });

  test("cria rascunho privado no /admin/blog com proteção de saída, publica com confirmação, valida leitura/filtros URL e arquiva", async ({
    page,
  }) => {
    const suffix = Date.now().toString(36);
    const title = `Guia prático de frete e cupom ${suffix}`;
    const slug = `guia-pratico-frete-cupom-${suffix}`;
    const excerpt =
      "Aprenda a conferir o valor total com frete e regras do cupom antes de fechar a compra online.";
    const markdown = [
      "## Some o frete antes de comemorar",
      "",
      "Um desconto de **20% OFF** pode desaparecer quando o frete custa caro. Sempre abra o carrinho completo.",
      "",
      "```",
      "PRECO_REAL = PRODUTO + FRETE - CUPOM",
      "```",
      "",
      "## Confira as regras do cupom",
      "",
      "- Leia o pedido mínimo exigido",
      "- Verifique a data de validade",
      "",
      "> Economia real é o total que sai do seu bolso.",
    ].join("\n");

    // 1. Acessa /admin/blog e abre editor dedicado
    await gotoInteractive(page, "/admin/blog");
    await expect(page.getByRole("heading", { name: "Blog editorial", level: 1 })).toBeVisible();
    await page
      .getByRole("button", { name: /Novo artigo|Criar primeiro artigo/ })
      .first()
      .click();
    await expect(page.getByRole("region", { name: "Criar novo artigo do blog" })).toBeVisible();
    await expect(page.locator("#blog-title")).toHaveAttribute("maxlength", "180");
    await expect(page.locator("#blog-excerpt")).toHaveAttribute("maxlength", "360");

    // 2. Proteção contra descarte acidental de texto não salvo
    await page.locator("#blog-title").fill(title);
    await page.getByRole("button", { name: "Voltar à lista de artigos" }).click();
    await expect(page.getByText(/alterações não salvas neste artigo/i)).toBeVisible();
    await page.getByRole("button", { name: "Continuar editando" }).click();

    // 3. Preenche rascunho, testa Prévia fiel (com byline e bloco de código legível) e salva sem fechar editor
    await page.locator("#blog-slug").fill(slug);
    await page.locator("#blog-category").selectOption("economia-no-dia-a-dia");
    await page.locator("#blog-excerpt").fill(excerpt);
    await page.locator("#blog-content").fill(markdown);
    await page.locator("#blog-tags").fill("frete, cupons");
    await page.locator("#blog-author").fill("Giulia");

    await page.getByRole("tab", { name: "Prévia" }).click();
    await expect(page.getByText("Some o frete antes de comemorar")).toBeVisible();
    await expect(page.getByText("Por Giulia")).toBeVisible();
    await page.getByRole("tab", { name: "Escrever" }).click();

    await page.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(page.getByText(`Rascunho "${title}" salvo com sucesso.`)).toBeVisible();
    // Editor permanece aberto após salvar rascunho e sai sem aviso quando não há pendências
    await expect(page.getByRole("region", { name: "Editar artigo do blog" })).toBeVisible();
    await page.getByRole("button", { name: "Voltar à lista de artigos" }).click();

    // Confirma que rascunho NÃO vaza para o /blog público
    await gotoStable(page, `/blog/${slug}`);
    await expect(
      page.getByRole("heading", { name: "Não encontramos esse conteúdo.", level: 1 }),
    ).toBeVisible();

    // 4. Volta ao /admin/blog e publica com confirmação contextual + Desfazer disponível
    await gotoInteractive(page, "/admin/blog");
    const postItem = page.locator("li").filter({ hasText: title });
    await expect(postItem).toBeVisible();
    await postItem.getByRole("button", { name: "Publicar" }).click();
    await expect(postItem.getByRole("button", { name: "Confirmar publicação" })).toBeVisible();
    await postItem.getByRole("button", { name: "Confirmar publicação" }).click();
    await expect(page.getByText(`Artigo "${title}" publicado em /blog/${slug}.`)).toBeVisible();
    await expect(page.getByRole("button", { name: "Desfazer" })).toBeVisible();

    // 5. Confirma listagem no /blog, filtro clicável por #tag persistido na URL e busca
    await gotoStable(page, "/blog");
    await expect(page.getByRole("link", { name: title }).first()).toBeVisible();

    await page.getByRole("link", { name: "#frete" }).first().click();
    await expect(page).toHaveURL(/tag=frete/);
    await expect(page.getByRole("link", { name: title }).first()).toBeVisible();
    await page.getByRole("link", { name: /Remover filtro do tema frete/i }).click();
    await expect(page).not.toHaveURL(/tag=frete/);

    await page.locator("#busca-blog").fill("termo-inexistente-xyz");
    await page.locator("#busca-blog").press("Enter");
    await expect(page.getByText("Não encontramos artigos para essa busca.")).toBeVisible();
    await page.getByRole("button", { name: "Limpar filtros" }).click();
    await expect(page.getByRole("link", { name: title }).first()).toBeVisible();

    // 6. Abre /blog/$slug e valida conteúdo, contraste do bloco de código, ToC, breadcrumb e overflow
    await page.getByRole("link", { name: title }).first().click();
    await expect(page).toHaveURL(new RegExp(`/blog/${slug}$`));
    await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Some o frete antes de comemorar", level: 2 }),
    ).toBeVisible();
    await expect(page.getByText("Economia real é o total que sai do seu bolso.")).toBeVisible();

    const codeContrast = await page
      .locator("article pre")
      .first()
      .evaluate((el) => {
        const style = window.getComputedStyle(el);
        return { color: style.color, backgroundColor: style.backgroundColor };
      });
    expect(codeContrast.color).not.toBe(codeContrast.backgroundColor);

    const isMobile = (page.viewportSize()?.width ?? 1280) < 1024;
    if (isMobile) {
      const mobileTocToggle = page.getByText(/Neste artigo \(2 seções\)/);
      await expect(mobileTocToggle).toBeVisible();
      await mobileTocToggle.click();
      await expect(
        page.getByRole("link", { name: "Some o frete antes de comemorar" }).first(),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "Voltar ao Manual do Liso" })).toBeVisible();
      await expect(page.getByPlaceholder("Produto ou loja")).toHaveCount(0);
    } else {
      await expect(page.getByRole("complementary", { name: "Índice do artigo" })).toBeVisible();
    }

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);

    // 7. Confirma presença no sitemap.xml
    const sitemapResponse = await page.request.get("/sitemap.xml");
    expect(sitemapResponse.ok()).toBe(true);
    const sitemapXml = await sitemapResponse.text();
    expect(sitemapXml).toContain("/blog</loc>");
    expect(sitemapXml).toContain(`/blog/${slug}</loc>`);

    // 8. Arquiva via menu "Mais ações" com confirmação contextual e valida 404 imediato
    await gotoInteractive(page, "/admin/blog");
    const publishedRow = page.locator("li").filter({ hasText: title });
    await publishedRow.getByRole("button", { name: /Mais ações/i }).click();
    await publishedRow.getByRole("menuitem", { name: "Arquivar" }).click();
    await expect(
      publishedRow.getByRole("button", { name: "Confirmar arquivamento" }),
    ).toBeVisible();
    await publishedRow.getByRole("button", { name: "Confirmar arquivamento" }).click();
    await expect(page.getByText(`Artigo "${title}" arquivado e retirado do /blog.`)).toBeVisible();

    await gotoStable(page, `/blog/${slug}`);
    await expect(
      page.getByRole("heading", { name: "Não encontramos esse conteúdo.", level: 1 }),
    ).toBeVisible();
  });
});
