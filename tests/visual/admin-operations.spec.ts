import { expect, test } from "@playwright/test";

test.describe("Central Inteligente de Operações (/admin)", () => {
  test.beforeEach(async ({ page, baseURL }) => {
    await page.context().addCookies([
      {
        name: "toliso_local_admin_role",
        value: "owner",
        url: baseURL ?? "http://127.0.0.1:8080",
      },
    ]);
  });

  test("envia cabeçalhos privados no-store/no-referrer e renderiza workspace operacional sem overflow", async ({
    page,
  }) => {
    const response = await page.request.get("/admin");
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(response.headers()["referrer-policy"]).toBe("no-referrer");

    await page.goto("/admin");
    await expect(
      page.getByRole("heading", { name: "Central de operações", level: 1 }),
    ).toBeVisible();
    await expect(page.getByText("Novas oportunidades")).toBeVisible();
    await expect(page.getByText("Ações rápidas")).toBeVisible();
    await expect(page.getByText("Fila de trabalho prioritária")).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test("jornada completa: capturar texto promocional -> editar -> revisar -> publicar -> gerar distribuição", async ({
    page,
  }) => {
    await page.goto("/admin/captura");
    await expect(page.getByRole("heading", { name: "Central de captura", level: 1 })).toBeVisible();

    const uniqueSuffix = Date.now().toString(36);
    const promoInput = [
      `Curso Intensivo Playwright ${uniqueSuffix}`,
      "De R$ 249,90 por R$ 89,90",
      "Cupom: TESTE10",
    ].join("\n");

    await page.locator("#capture-inbox-textarea").fill(promoInput);
    await expect(page.getByText("1 oportunidade(s) detectada(s)")).toBeVisible();
    await page.getByRole("button", { name: /Processar 1 oportunidade/i }).click();

    // Aguarda item aparecer na fila persistente e abre exatamente esse item
    const captureRow = page
      .locator("li", { hasText: `Curso Intensivo Playwright ${uniqueSuffix}` })
      .first();
    await expect(captureRow).toBeVisible({ timeout: 15_000 });

    const openEditorBtn = captureRow.getByRole("button", {
      name: /Revisar no editor|Continuar manualmente|Abrir rascunho/i,
    });
    await openEditorBtn.click();
    await expect(page).toHaveURL(/\/admin\/ofertas\/drf_/);
    await expect(
      page.getByRole("heading", { name: "Cadastro inteligente", level: 1 }),
    ).toBeVisible();

    // Testa adaptação contextual para produto Digital (sem campos de frete)
    await page.getByRole("button", { name: /Digital \/ Curso/i }).click();
    await expect(page.locator("#offer-license")).toBeVisible();
    await expect(page.locator("#offer-shipping")).toHaveCount(0);

    // Preenche campos obrigatórios pendentes
    await page.locator("#offer-store").selectOption("str_udemy");
    await page.locator("#offer-category").selectOption("informatica");
    await page
      .locator("#offer-destination-url")
      .fill(`https://www.udemy.com/course/playwright-${uniqueSuffix}`);
    await page
      .locator("#offer-source-url")
      .fill(`https://www.udemy.com/course/playwright-${uniqueSuffix}`);
    await page
      .locator("#offer-permission")
      .fill("Conferência manual direta na página oficial da Udemy");
    await page.locator("#admin-media-url").fill("https://cdn.example.com/curso-playwright.jpg");
    await page.getByRole("button", { name: "Adicionar URL" }).click();
    await page.getByLabel(/Confirmo que a imagem tem permissão de uso editorial/i).check();
    await page.getByRole("button", { name: "+3 dias", exact: true }).click();
    await page
      .locator("#offer-description")
      .fill("Curso prático completo de automação de testes com Playwright e TypeScript.");

    // Salva rascunho e verifica feedback persistente
    await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
    await expect(page.getByText(/Rascunho v\d+ salvo com sucesso/i)).toBeVisible();

    // Abre revisão comercial, marca checklist, confirma conferência e publica
    await page
      .getByRole("button", { name: /Revisar/i })
      .last()
      .click();
    const dialog = page.getByRole("dialog", { name: "Revisão comercial da oferta" });
    await expect(dialog).toBeVisible();

    const checkboxes = dialog.locator('input[type="checkbox"]');
    const count = await checkboxes.count();
    for (let i = 0; i < count; i += 1) {
      await checkboxes.nth(i).check();
    }

    await dialog.getByRole("button", { name: /Confirmar conferência/i }).click();
    await expect(dialog.getByText(/Conferido para v/i)).toBeVisible();

    await dialog.getByRole("button", { name: /Publicar na vitrine/i }).click();
    await expect(page.getByText(/Oferta publicada com sucesso/i)).toBeVisible();

    // Verifica que aparece na tela de distribuição com texto determinístico
    await page.goto("/admin/distribuicao");
    await expect(
      page.getByRole("heading", { name: "Distribuição de conteúdo", level: 1 }),
    ).toBeVisible();
    await expect(
      page.getByText(`Curso Intensivo Playwright ${uniqueSuffix}`).first(),
    ).toBeVisible();
  });

  test("bloqueia acesso operacional para conta comum e permite restaurar perfil local", async ({
    page,
  }) => {
    await page.goto("/admin");
    await expect(
      page.getByRole("heading", { name: "Central de operações", level: 1 }),
    ).toBeVisible();

    // Alterna para perfil sem permissão operacional
    await page.getByRole("button", { name: "Sem acesso", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: /Sua conta não possui acesso operacional/i }),
    ).toBeVisible();

    // Restaura perfil Gestora (Owner)
    await page.getByRole("button", { name: /Entrar como Gestora/i }).click();
    await expect(
      page.getByRole("heading", { name: "Central de operações", level: 1 }),
    ).toBeVisible();
  });

  test("rotas secundárias carregam corretamente sem overflow horizontal", async ({ page }) => {
    const routes = [
      { path: "/admin/ofertas", heading: "Ofertas e rascunhos" },
      { path: "/admin/produtos", heading: "Produtos base" },
      { path: "/admin/cupons", heading: "Cupons editoriais" },
      { path: "/admin/atividade", heading: "Auditoria e histórico" },
      { path: "/admin/ia", heading: "Integrações LLM" },
      { path: "/admin/configuracoes", heading: "Configurações" },
    ];

    for (const r of routes) {
      await page.goto(r.path);
      await expect(page.getByRole("heading", { name: r.heading, level: 1 })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `overflow horizontal em ${r.path}`).toBe(false);

      if (r.path === "/admin/ia") {
        await expect(
          page.locator('[aria-labelledby="ai-integration-overview"] [role="status"]'),
        ).toHaveText(
          /^(Nenhum provedor configurado|Nenhum provedor ativo|Configurada, mas desativada)$/,
        );
        await expect(
          page.getByRole("button", { name: "Ative um provedor para testar", exact: true }),
        ).toBeDisabled();

        const unsafeLinks = await page.locator('a[target="_blank"]').evaluateAll((anchors) =>
          anchors
            .filter((anchor) => {
              const rel = new Set(anchor.getAttribute("rel")?.split(/\s+/).filter(Boolean) ?? []);
              return !rel.has("noopener") || !rel.has("noreferrer");
            })
            .map((anchor) => anchor.getAttribute("href")),
        );
        expect(unsafeLinks).toEqual([]);
      }
    }
  });

  test("captura 1-clique via #clip= importa título, preços e imagens do parceiro na fila", async ({
    page,
  }) => {
    const suffix = Date.now().toString(36);
    const clipPayload = {
      url: `https://www.mercadolivre.com.br/produto-clip-${suffix}/p/MLB987654321`,
      name: `Fone Gamer Bookmarklet ${suffix}`,
      description: "Capturado diretamente da aba autenticada.",
      currentPrice: 189.9,
      originalPrice: 279.9,
      imageUrl: "https://http2.mlstatic.com/D_NQ_NP_111222-O.webp",
      gallery: ["https://http2.mlstatic.com/D_NQ_NP_333444-O.webp"],
      highlights: ["Som surround 7.1", "Microfone removível"],
    };
    const encoded = encodeURIComponent(
      Buffer.from(JSON.stringify(clipPayload), "utf8").toString("base64"),
    );

    await page.goto(`/admin/captura#clip=${encoded}`);
    await expect(page.getByRole("heading", { name: "Central de captura", level: 1 })).toBeVisible();
    await expect(page.getByText(`Fone Gamer Bookmarklet ${suffix}`).first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/2 imagens do parceiro capturadas/i).first()).toBeVisible();
  });

  test("página de configurações integra seções do painel e persiste padrões no servidor", async ({
    page,
  }) => {
    await page.goto("/admin/configuracoes");
    await expect(page.getByRole("heading", { name: "Configurações", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Conta operacional e sessão" })).toBeVisible();

    // Abre seção de Curadoria e publicação via navegação lateral/url
    await page.goto("/admin/configuracoes?secao=editorial");
    await expect(
      page.getByRole("heading", { name: "Padrões de curadoria e publicação" }),
    ).toBeVisible();
    const expiryField = page.locator("#settings-default-expiry-days");
    const previousExpiry = await expiryField.inputValue();
    const testExpiry = previousExpiry === "30" ? "29" : "30";
    const saveEditorialDefaults = page.getByRole("button", { name: "Salvar padrões editoriais" });
    await expiryField.fill(testExpiry);
    await expect(saveEditorialDefaults).toBeEnabled();
    await saveEditorialDefaults.click();
    await expect(
      page.getByText("Padrões de curadoria e publicação atualizados com sucesso."),
    ).toBeVisible();

    // Recarrega e confirma persistência
    await page.reload();
    await expect(expiryField).toHaveValue(testExpiry);

    // Restaura o valor anterior para manter o estado local previsível.
    await expiryField.fill(previousExpiry);
    await expect(saveEditorialDefaults).toBeEnabled();
    await saveEditorialDefaults.click();
    await expect(
      page.getByText("Padrões de curadoria e publicação atualizados com sucesso."),
    ).toBeVisible();

    // Verifica seções integradas: Lojas, Distribuição e Sistema sem overflow horizontal
    for (const section of [
      "lojas",
      "categorias",
      "captura",
      "distribuicao",
      "ia",
      "custos",
      "sistema",
    ]) {
      await page.goto(`/admin/configuracoes?secao=${section}`);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `overflow horizontal em ?secao=${section}`).toBe(false);
    }
  });

  test("permite inserir, alterar, ativar e remover API key diretamente no painel LLM (/admin/ia)", async ({
    page,
  }) => {
    await page.goto("/admin/ia");
    await expect(page.getByRole("heading", { name: "Integrações LLM", level: 1 })).toBeVisible();

    const geminiCard = page
      .locator("article", { has: page.getByRole("heading", { name: "Google Gemini", level: 4 }) })
      .first();

    // Abre o formulário do provedor Google Gemini
    await geminiCard
      .getByRole("button", { name: /Inserir API key|Alterar API key|Substituir API key/i })
      .click();

    // Validação de campo obrigatório ao enviar vazio
    await geminiCard.getByRole("button", { name: "Salvar no servidor" }).click();
    await expect(geminiCard.getByRole("alert")).toContainText(/Informe a chave de API/i);

    // Insere API key e salva no servidor
    const fakeKey = "AIzaSyPlaywrightTestKey000111222";
    await geminiCard.locator("#provider-api-key-gemini").fill(fakeKey);
    await geminiCard.locator("#provider-model-gemini").fill("gemini-2.5-flash");
    await geminiCard.getByRole("button", { name: "Salvar no servidor" }).click();

    await expect(page.getByText(/Chave salva com criptografia no servidor/i)).toBeVisible();
    await expect(geminiCard.getByText("Salva no painel")).toBeVisible();
    // Garante que a chave não aparece renderizada no HTML da página
    expect(await page.content()).not.toContain(fakeKey);
    await expect(
      geminiCard.getByRole("button", { name: "Testar provedor", exact: true }),
    ).toBeVisible();

    // O salvamento do toggle é confirmado mesmo se a atualização do snapshot falhar.
    await page.route("**/_serverFn/**", async (route) => {
      if (route.request().method() === "GET") return route.abort("failed");
      return route.continue();
    });
    await page.getByRole("button", { name: "Ativar IA no app", exact: true }).click();
    await expect(page.getByText(/Enriquecimento por IA ativado no painel/i)).toBeVisible();
    await expect(
      page.getByRole("alert").filter({ hasText: "Não foi possível atualizar o painel." }),
    ).toBeVisible();
    await page.unroute("**/_serverFn/**");
    await page.getByRole("button", { name: "Recarregar dados do painel" }).click();
    await expect(
      page.getByRole("button", { name: "Testar provedor ativo", exact: true }),
    ).toBeEnabled();

    // Altera a API key existente
    await geminiCard.getByRole("button", { name: "Alterar API key" }).click();
    await geminiCard.locator("#provider-api-key-gemini").fill("AIzaSyPlaywrightUpdatedKey999888");
    await geminiCard.getByRole("button", { name: "Salvar no servidor" }).click();
    await expect(page.getByText(/Chave salva com criptografia no servidor/i)).toBeVisible();

    // Pausa e remove a chave salva para manter o ambiente limpo
    await page.getByRole("button", { name: "Pausar IA no app", exact: true }).click();
    await geminiCard.getByRole("button", { name: "Alterar API key" }).click();
    await geminiCard.getByRole("button", { name: "Remover", exact: true }).click();
    await geminiCard.getByRole("button", { name: "Confirmar remoção", exact: true }).click();
    await expect(page.getByText(/Configuração do provedor removida do painel/i)).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });
});
