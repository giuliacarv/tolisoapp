import { expect, test } from "@playwright/test";
import { gotoInteractive } from "./utils/stabilize";

test.describe("Central Inteligente de Operações (/admin)", () => {
  test.beforeEach(async ({ page, baseURL }) => {
    await page.context().addCookies([
      {
        name: "pescaoferta_local_admin_role",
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

    await gotoInteractive(page, "/admin");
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
    await gotoInteractive(page, "/admin/captura");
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
    await gotoInteractive(page, "/admin/distribuicao");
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
    await gotoInteractive(page, "/admin");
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
      await gotoInteractive(page, r.path);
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

    await gotoInteractive(page, `/admin/captura#clip=${encoded}`);
    await expect(page.getByRole("heading", { name: "Central de captura", level: 1 })).toBeVisible();
    await expect(page.getByText(`Fone Gamer Bookmarklet ${suffix}`).first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/2 imagens do parceiro capturadas/i).first()).toBeVisible();
  });

  test("página de configurações integra seções do painel e persiste padrões no servidor", async ({
    page,
  }) => {
    await gotoInteractive(page, "/admin/configuracoes");
    await expect(page.getByRole("heading", { name: "Configurações", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Conta operacional e sessão" })).toBeVisible();

    // Abre seção de Curadoria e publicação via navegação lateral/url
    await gotoInteractive(page, "/admin/configuracoes?secao=editorial");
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
      "fontes",
      "categorias",
      "captura",
      "distribuicao",
      "ia",
      "custos",
      "sistema",
    ]) {
      await gotoInteractive(page, `/admin/configuracoes?secao=${section}`);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `overflow horizontal em ?secao=${section}`).toBe(false);
    }
  });

  test("registra uma ficha de fonte sem marcar conexão não testada como aprovada", async ({
    page,
  }) => {
    await gotoInteractive(page, "/admin/configuracoes?secao=fontes");
    await expect(
      page.getByRole("heading", { name: "Fontes e evidências de acesso" }),
    ).toBeVisible();
    const capabilitySelect = page.locator("#source-capability-awin");
    const firstCapabilityOption = capabilitySelect.locator("option").nth(1);
    const firstCapability = await firstCapabilityOption.getAttribute("value");
    const firstCapabilityLabel = await firstCapabilityOption.textContent();
    expect(firstCapability).toBeTruthy();
    expect(firstCapabilityLabel).toBeTruthy();
    await capabilitySelect.selectOption(firstCapability!);
    await page.getByRole("button", { name: "Adicionar ficha" }).first().click();

    const capabilityCard = page.locator("details").filter({ hasText: firstCapabilityLabel! });
    await expect(capabilityCard).toContainText("Evidência incompleta");
    await expect(capabilityCard).toContainText("Conexão: Não testada");
    await capabilityCard.locator("summary").click();
    await expect(
      capabilityCard.locator("#source-awin-" + firstCapability + "-channelEligibility"),
    ).toHaveValue("unknown");
  });

  test("cria e retenta um rascunho de cupom sem duplicar o registro", async ({ page }) => {
    await gotoInteractive(page, "/admin/cupons");
    await page.getByRole("button", { name: "Novo cupom", exact: true }).click();

    const suffix = crypto.randomUUID();
    const title = `Cupom de teste isolado ${suffix}`;
    const code = `teste${suffix.slice(0, 8)}`;
    await page.locator("#coupon-title").fill(title);
    await page.locator("#coupon-code").fill(code);
    await page.locator("#coupon-discount-value").fill("15");

    let postAttempts = 0;
    let responseLost = false;
    await page.route("**/_serverFn/**", async (route) => {
      if (route.request().method() === "POST") {
        postAttempts += 1;
        if (!responseLost) {
          responseLost = true;
          await route.fetch();
          await route.abort("failed");
          return;
        }
      }
      await route.continue();
    });

    await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.locator("#coupon-title")).toHaveValue(title);
    await expect(page.locator("#coupon-code")).toHaveValue(code.toUpperCase());

    await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("salvo com sucesso");
    await page.unroute("**/_serverFn/**");

    expect(postAttempts).toBe(2);

    let coupon = page.locator("article").filter({ hasText: title });
    await expect(coupon).toHaveCount(1);
    await page.reload();
    coupon = page.locator("article").filter({ hasText: title });
    await expect(coupon).toHaveCount(1);
    await coupon.getByRole("button", { name: "Editar", exact: true }).click();
    await expect(page.locator("#coupon-code")).toHaveValue(code.toUpperCase());
    await expect(page.locator("#coupon-discount-value")).toHaveValue("15");

    const description = "Alteração persistida no rascunho de teste.";
    await page.locator("#coupon-description").fill(description);
    await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("salvo com sucesso");
    await expect(coupon).toContainText(description);
    await page.reload();
    await expect(page.locator("article").filter({ hasText: title })).toContainText(description);
  });

  test("publica e pausa benefício automático em estado temporário de teste", async ({ page }) => {
    await gotoInteractive(page, "/admin/cupons");
    await page.getByRole("button", { name: "Novo cupom", exact: true }).click();

    const title = `Benefício automático de teste ${crypto.randomUUID()}`;
    await page.locator("#coupon-title").fill(title);
    await page.getByRole("radio", { name: "Benefício automático sem código", exact: true }).click();
    await page.locator("#coupon-discount-type").selectOption("shipping");
    await page
      .locator("#coupon-terms")
      .fill("Fixture privada da suíte local, sem oferta comercial.");
    await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("salvo com sucesso");

    let coupon = page.locator("article").filter({ hasText: title });
    await expect(coupon).toContainText("Frete grátis");
    await page.reload();
    coupon = page.locator("article").filter({ hasText: title });
    await coupon.getByRole("button", { name: "Editar", exact: true }).click();
    await expect(
      page.getByRole("radio", { name: "Benefício automático sem código", exact: true }),
    ).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("#coupon-code")).toHaveCount(0);

    await page
      .locator('input[placeholder="Referência que autoriza divulgar o código e as condições"]')
      .fill("Fixture privada de teste automatizado; sem alegação de autorização comercial.");
    await page.locator("#coupon-source-url").fill("https://www.amazon.com.br");
    await page.locator("#coupon-destination-url").fill("https://www.amazon.com.br");
    await page.getByRole("button", { name: "+3d", exact: true }).click();
    await page
      .getByRole("checkbox", { name: /Confirmo que conferi manualmente este cupom agora/i })
      .check();
    await page.getByRole("button", { name: "Publicar cupom", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("publicado com sucesso");
    await expect(coupon).toContainText("Publicado");

    await coupon.getByRole("button", { name: "Editar", exact: true }).click();
    await page.getByRole("button", { name: "Pausar cupom", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("pausado e removido da vitrine pública");
    await expect(coupon).toContainText("Pausado");
    await page.reload();
    await expect(page.locator("article").filter({ hasText: title })).toContainText("Pausado");
  });

  test("associa erro de validação do cupom ao campo e preserva o formulário", async ({ page }) => {
    await gotoInteractive(page, "/admin/cupons");
    await page.getByRole("button", { name: "Novo cupom", exact: true }).click();
    await page.locator("#coupon-title").fill(`Cupom sem código ${crypto.randomUUID()}`);
    await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();

    const codeField = page.locator("#coupon-code");
    await expect(page.getByRole("alert")).toContainText("Informe o código promocional");
    await expect(codeField).toHaveAttribute("aria-invalid", "true");
    await expect(codeField).toBeFocused();
    const describedBy = await codeField.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    await expect(page.locator(`#${describedBy}`)).toContainText("Informe o código promocional");
    await expect(page.locator("#coupon-title")).toHaveValue(/Cupom sem código/);
  });

  test("permite inserir, alterar, ativar e remover API key diretamente no painel LLM (/admin/ia)", async ({
    page,
  }) => {
    await gotoInteractive(page, "/admin/ia");
    await expect(page.getByRole("heading", { name: "Integrações LLM", level: 1 })).toBeVisible();
    await expect(page.getByRole("status")).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Provedor ativo no app" })).toBeVisible();

    const geminiCard = page
      .locator("article", { has: page.getByRole("heading", { name: "Google Gemini", level: 4 }) })
      .first();
    const geminiDocsLink = geminiCard.getByRole("link", {
      name: "Documentação do provedor",
    });
    await expect(geminiDocsLink).toHaveAttribute(
      "href",
      "https://ai.google.dev/gemini-api/docs/models",
    );
    await expect(geminiDocsLink).toHaveAttribute("rel", "noopener noreferrer");

    // Abre o formulário do provedor Google Gemini
    const configureButton = geminiCard.getByRole("button", {
      name: /Inserir API key|Alterar API key|Substituir API key/i,
    });
    const configureControl = geminiCard.locator(
      'button[aria-controls="provider-config-form-gemini"]',
    );
    await configureButton.click();
    await expect(configureControl).toHaveAttribute("aria-expanded", "true");
    await expect(configureControl).toHaveAttribute("aria-controls", "provider-config-form-gemini");
    const apiKeyInput = geminiCard.getByRole("textbox", { name: "API key" });
    await expect(apiKeyInput).toHaveAttribute("type", "password");
    await geminiCard.getByRole("button", { name: "Mostrar API key" }).click();
    await expect(apiKeyInput).toHaveAttribute("type", "text");
    await geminiCard.getByRole("button", { name: "Ocultar API key" }).click();
    await expect(apiKeyInput).toHaveAttribute("type", "password");

    // Validação de campo obrigatório ao enviar vazio
    const pricingMode = geminiCard.getByRole("combobox", { name: "Cobrança do modelo" });
    await pricingMode.selectOption("free");
    await expect(pricingMode).toHaveValue("free");
    await geminiCard.getByRole("button", { name: "Salvar no servidor" }).click();
    const fieldError = geminiCard.getByRole("alert");
    await expect(fieldError).toContainText(/Informe a chave de API/i);
    await expect(apiKeyInput).toHaveAttribute("aria-invalid", "true");
    await expect(apiKeyInput).toHaveAttribute("aria-describedby", "provider-error-gemini");
    await expect(pricingMode).toHaveValue("free");

    // Insere API key e salva no servidor
    const fakeKey = "AIzaSyPlaywrightTestKey000111222";
    await geminiCard.locator("#provider-api-key-gemini").fill(fakeKey);
    await geminiCard.locator("#provider-model-gemini").fill("gemini-3.5-flash-lite");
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

  test("exige e persiste tarifas do modelo pago sem chamar o provedor", async ({ page }) => {
    await gotoInteractive(page, "/admin/ia");
    await expect(page.getByRole("heading", { name: "Integrações LLM", level: 1 })).toBeVisible();

    const openAiCard = page
      .locator("article", {
        has: page.getByRole("heading", { name: "OpenAI", exact: true, level: 4 }),
      })
      .first();
    await expect(openAiCard).toContainText("Tarifa pendente");
    await openAiCard
      .getByRole("button", { name: /Inserir API key|Alterar API key|Substituir API key/i })
      .click();
    await openAiCard.getByRole("combobox", { name: "Cobrança do modelo" }).selectOption("paid");
    await openAiCard.locator("#provider-api-key-openai").fill("sk-PlaywrightOnlyFakeKey12345");
    await openAiCard.locator("#provider-model-openai").fill("gpt-6.2-sol");
    await openAiCard.getByRole("button", { name: "Salvar no servidor" }).click();

    const pricingError = openAiCard.getByRole("alert");
    await expect(pricingError).toContainText("Informe tarifas válidas");
    await expect(openAiCard.locator("#provider-input-rate-openai")).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    await openAiCard.locator("#provider-input-rate-openai").fill("2");
    await openAiCard.locator("#provider-output-rate-openai").fill("10");
    await openAiCard.getByRole("button", { name: "Salvar no servidor" }).click();
    await expect(page.getByText(/Chave salva com criptografia no servidor/i)).toBeVisible();
    await expect(openAiCard).toContainText("Entrada US$ 2.000000");
    await expect(openAiCard).toContainText("saída US$ 10.000000");
    await expect(openAiCard).toContainText("Pago");
    expect(await page.content()).not.toContain("sk-PlaywrightOnlyFakeKey12345");

    await openAiCard.getByRole("button", { name: "Alterar API key" }).click();
    await openAiCard.getByRole("button", { name: "Remover", exact: true }).click();
    await openAiCard.getByRole("button", { name: "Confirmar remoção", exact: true }).click();
    await expect(page.getByText(/Configuração do provedor removida do painel/i)).toBeVisible();
  });

  test("LLM permite chegar ao controle de configuração por teclado com foco visível", async ({
    page,
  }) => {
    await gotoInteractive(page, "/admin/ia");
    await expect(page.getByRole("heading", { name: "Integrações LLM", level: 1 })).toBeVisible();
    const skipLink = page.getByRole("link", { name: "Pular para o conteúdo operacional" });
    await page.keyboard.press("Tab");
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();
    await page.keyboard.press("Enter");

    const configureButton = page
      .getByRole("button", { name: /Inserir API key|Alterar API key|Substituir API key/i })
      .first();
    let foundVisibleFocus = false;
    for (let index = 0; index < 80; index++) {
      const isFocused = await configureButton.evaluate(
        (button) => button === document.activeElement,
      );
      if (isFocused) {
        foundVisibleFocus = await configureButton.evaluate((button) =>
          button.matches(":focus-visible"),
        );
        break;
      }
      await page.keyboard.press("Tab");
    }

    expect(foundVisibleFocus).toBe(true);
  });

  test("textos da página LLM mantêm contraste AA nos dois temas", async ({ page }) => {
    await gotoInteractive(page, "/admin/ia");
    await expect(page.getByRole("heading", { name: "Integrações LLM", level: 1 })).toBeVisible();
    await page.addStyleTag({
      content:
        "*, *::before, *::after { transition: none !important; animation: none !important; }",
    });

    for (const theme of ["light", "dark"] as const) {
      const currentTheme = await page.locator("html").getAttribute("data-admin-theme");
      if (currentTheme !== theme) {
        await page
          .getByRole("button", {
            name: currentTheme === "dark" ? "Ativar modo claro" : "Ativar modo escuro",
          })
          .click();
      }
      await expect(page.locator("html")).toHaveAttribute("data-admin-theme", theme);

      const results = await page.evaluate(() => {
        const context = document.createElement("canvas").getContext("2d");
        if (!context) throw new Error("Canvas 2D indisponível para medir contraste");

        const rgba = (color: string): [number, number, number, number] => {
          context.clearRect(0, 0, 1, 1);
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
          return Array.from(context.getImageData(0, 0, 1, 1).data).map((value) => value / 255) as [
            number,
            number,
            number,
            number,
          ];
        };
        const composite = (
          foreground: [number, number, number, number],
          background: [number, number, number, number],
        ): [number, number, number, number] => {
          const alpha = foreground[3] + background[3] * (1 - foreground[3]);
          if (!alpha) return [0, 0, 0, 0];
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
        const luminance = ([red, green, blue]: [number, number, number, number]) =>
          [red, green, blue]
            .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
            .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);

        const targets = Array.from(
          document.querySelectorAll<HTMLElement>(
            "main h1, main h2, main h3, main p, main span, main a, main button, main label, main li, main strong, [role=status]",
          ),
        ).filter((element) => {
          const rect = element.getBoundingClientRect();
          return (
            rect.width > 0 &&
            rect.height > 0 &&
            Boolean(element.textContent?.trim()) &&
            !(element instanceof HTMLButtonElement && element.disabled)
          );
        });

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
          const style = getComputedStyle(element);
          const foreground = composite(rgba(style.color), background);
          const foregroundLuminance = luminance(foreground);
          const backgroundLuminance = luminance(background);
          const ratio =
            (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
            (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
          const size = Number.parseFloat(style.fontSize);
          const large =
            size >= 24 || (size >= 18.66 && Number.parseInt(style.fontWeight, 10) >= 700);
          return {
            text: element.textContent?.trim().slice(0, 80) ?? element.tagName,
            foreground: style.color,
            background: background.map((channel) => Number(channel.toFixed(3))),
            ratio,
            minimum: large ? 3 : 4.5,
          };
        });
      });

      expect(
        results.filter(({ ratio, minimum }) => ratio < minimum),
        `${theme} contrast failures`,
      ).toEqual([]);
    }
  });
});
