import { expect, test, type Page } from "@playwright/test";
import { gotoStable } from "./utils/stabilize";

test.beforeEach(async ({ page, baseURL }) => {
  await page.context().addCookies([
    {
      name: "pescaoferta_local_admin_role",
      value: "owner",
      url: baseURL ?? "http://127.0.0.1:8080",
    },
  ]);
});

async function createManual(page: Page, path = "/admin/produtos") {
  await gotoStable(page, path);
  await page
    .getByRole("button", {
      name: path === "/admin/produtos" ? "Novo rascunho manual" : "Nova oferta manual",
      exact: true,
    })
    .click();
  const name = `Produto de teste isolado ${crypto.randomUUID()}`;
  await page.getByLabel("Nome do produto *", { exact: true }).fill(name);
  await page.getByLabel("Preço atual (R$)", { exact: true }).fill("89,90");
  await page.screenshot({
    path: test.info().outputPath("manual-dialog.png"),
  });
  await page.getByRole("button", { name: "Salvar e continuar no editor" }).click();
  await expect(page).toHaveURL(/\/admin\/ofertas\/drf_/);
  await expect(page.locator("#offer-name")).toHaveValue(name);
  await expect(page.locator("#offer-current-price")).toHaveValue("89.9");
  return name;
}

test("URL já cadastrada bloqueia duplicação e preserva o segundo formulário", async ({ page }) => {
  const suffix = crypto.randomUUID();
  const url = `https://www.amazon.com.br/dp/MANUAL-${suffix}`;
  for (const name of [`Primeiro produto ${suffix}`, `Outro nome ${suffix}`]) {
    await gotoStable(page, "/admin/produtos");
    await page.getByRole("button", { name: "Novo rascunho manual", exact: true }).click();
    await page.getByLabel("Nome do produto *", { exact: true }).fill(name);
    await page.getByLabel("Link original do produto").fill(url);
    await page.getByRole("button", { name: "Salvar e continuar no editor" }).click();
    if (name.startsWith("Primeiro")) {
      await expect(page).toHaveURL(/\/admin\/ofertas\/drf_/);
    } else {
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByRole("alert")).toContainText("Já existe um cadastro");
      await expect(dialog.getByLabel("Nome do produto *", { exact: true })).toHaveValue(name);
      await expect(dialog.getByLabel("Link original do produto")).toHaveValue(url);
      await expect(
        dialog.getByRole("button", { name: "Salvar e continuar no editor" }),
      ).toBeEnabled();
    }
  }
});

test("identifica e foca o primeiro campo inválido do cadastro manual", async ({ page }) => {
  await gotoStable(page, "/admin/produtos");
  await page.getByRole("button", { name: "Novo rascunho manual", exact: true }).click();

  const nameField = page.getByLabel("Nome do produto *", { exact: true });
  const priceField = page.getByLabel("Preço atual (R$)", { exact: true });
  const sourceField = page.getByLabel("Link original do produto", { exact: true });
  const alert = page.getByRole("alert");

  await nameField.fill("   ");
  await priceField.fill("89,90");
  await page.getByRole("button", { name: "Salvar e continuar no editor" }).click();
  await expect(alert).toContainText("Informe o nome");
  await expect(nameField).toHaveAttribute("aria-invalid", "true", { timeout: 1500 });
  await expect(nameField).toHaveAttribute("aria-describedby", "manual-error");
  await expect(nameField).toBeFocused();

  await nameField.fill("Produto de teste de validação");
  await priceField.fill("abc");
  await page.getByRole("button", { name: "Salvar e continuar no editor" }).click();
  await expect(alert).toContainText("Informe o nome");
  await expect(priceField).toHaveAttribute("aria-invalid", "true");
  await expect(priceField).toHaveAttribute("aria-describedby", "manual-error");
  await expect(priceField).toBeFocused();

  await priceField.fill("");
  await sourceField.fill("http://www.amazon.com.br/produto");
  await page.getByRole("button", { name: "Salvar e continuar no editor" }).click();
  await expect(alert).toContainText("link HTTPS válido");
  await expect(sourceField).toHaveAttribute("aria-invalid", "true");
  await expect(sourceField).toHaveAttribute("aria-describedby", "manual-error");
  await expect(sourceField).toBeFocused();

  for (const viewport of [
    { width: 280, height: 720 },
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
    { width: 1920, height: 1080 },
  ]) {
    await page.setViewportSize(viewport);
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
  }
});

test("cadastro manual persiste após recarga e permite criar outro produto", async ({ page }) => {
  await createManual(page);
  await page.locator("#offer-description").fill("Descrição de teste\ncom condições preservadas.");
  await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  await expect(page.getByText(/Rascunho v\d+ salvo com sucesso/)).toBeVisible();
  await page.reload();
  await expect(page.locator("#offer-description")).toHaveValue(
    "Descrição de teste\ncom condições preservadas.",
  );
  const firstUrl = page.url();
  await createManual(page);
  expect(page.url()).not.toBe(firstUrl);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await page.screenshot({
    path: test.info().outputPath("manual-editor.png"),
    fullPage: true,
  });
});

test("preserva rascunho incompleto e permite completá-lo depois da recarga", async ({ page }) => {
  await gotoStable(page, "/admin/produtos");
  await page.getByRole("button", { name: "Novo rascunho manual", exact: true }).click();

  const name = `Rascunho incompleto ${crypto.randomUUID()}`;
  await page.getByLabel("Nome do produto *", { exact: true }).fill(name);
  await page.getByRole("button", { name: "Salvar e continuar no editor" }).click();

  await expect(page).toHaveURL(/\/admin\/ofertas\/drf_/);
  await expect(page.locator("#offer-name")).toHaveValue(name);
  await expect(page.locator("#offer-current-price")).toHaveValue("");

  await page.reload();
  await expect(page.locator("#offer-name")).toHaveValue(name);
  await expect(page.locator("#offer-current-price")).toHaveValue("");

  await page.locator("#offer-current-price").fill("39.90");
  await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  await expect(page.getByText(/Rascunho v\d+ salvo com sucesso/)).toBeVisible();
  await page.reload();
  await expect(page.locator("#offer-name")).toHaveValue(name);
  await expect(page.locator("#offer-current-price")).toHaveValue("39.9");
});

test("campos finais do editor ficam acessíveis acima da barra fixa", async ({ page }) => {
  await gotoStable(page, "/admin/produtos");
  await page.getByRole("button", { name: "Novo rascunho manual", exact: true }).click();
  const name = `Verificação de rolagem ${crypto.randomUUID()}`;
  await page.getByLabel("Nome do produto *", { exact: true }).fill(name);
  await page.getByLabel("Preço atual (R$)", { exact: true }).fill("89,90");
  await page.getByRole("button", { name: "Salvar e continuar no editor" }).click();
  await expect(page.locator("#offer-name")).toHaveValue(name);
  await expect(page.locator("#offer-terms")).toBeVisible();

  const finalField = page.locator("#offer-terms");
  for (const viewport of [
    { width: 280, height: 720 },
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
    { width: 1920, height: 1080 },
  ]) {
    await page.setViewportSize(viewport);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const toolbar = document.querySelector<HTMLElement>(".fixed.inset-x-0.bottom-0");
          const fieldset = document.querySelector<HTMLElement>("#offer-terms")?.closest("fieldset");
          if (!toolbar || !fieldset) return 0;
          const reserve = Number.parseFloat(
            getComputedStyle(fieldset).getPropertyValue("--offer-editor-toolbar-reserve"),
          );
          return reserve - toolbar.getBoundingClientRect().height;
        }),
      )
      .toBeGreaterThanOrEqual(8);

    await page.evaluate(() => {
      const toolbar = document.querySelector<HTMLElement>(".fixed.inset-x-0.bottom-0");
      if (!toolbar) return;

      document.documentElement.style.scrollBehavior = "auto";
      document.body.style.scrollBehavior = "auto";
      const scrollRoot = document.scrollingElement ?? document.documentElement;
      window.scrollTo({
        top: scrollRoot.scrollHeight,
        behavior: "instant",
      });
    });

    const readGeometry = () =>
      page.evaluate(() => {
        const toolbar = document.querySelector<HTMLElement>(".fixed.inset-x-0.bottom-0");
        const lastField = document.querySelector<HTMLElement>("#offer-terms");
        if (!toolbar || !lastField) return null;
        const fieldRect = lastField.getBoundingClientRect();
        const toolbarRect = toolbar.getBoundingClientRect();
        return {
          fieldBottom: fieldRect.bottom,
          toolbarTop: toolbarRect.top,
          viewportWidth: window.innerWidth,
          documentWidth: document.documentElement.scrollWidth,
        };
      });

    await expect
      .poll(async () => {
        const current = await readGeometry();
        return current ? current.fieldBottom <= current.toolbarTop - 8 : false;
      })
      .toBe(true);
    const geometry = await readGeometry();

    expect(geometry, `toolbar and final field at ${viewport.width}px`).not.toBeNull();
    expect(
      geometry!.fieldBottom,
      `final field above toolbar at ${viewport.width}px`,
    ).toBeLessThanOrEqual(geometry!.toolbarTop - 8);
    expect(
      geometry!.documentWidth,
      `no horizontal overflow at ${viewport.width}px`,
    ).toBeLessThanOrEqual(geometry!.viewportWidth);
    await expect(finalField).toBeInViewport();
  }
});

test("repetir após perder a resposta do cadastro reutiliza o mesmo rascunho", async ({ page }) => {
  await gotoStable(page, "/admin/produtos");
  await page.getByRole("button", { name: "Novo rascunho manual", exact: true }).click();

  const name = `Retry manual ${crypto.randomUUID()}`;
  await page.getByLabel("Nome do produto *", { exact: true }).fill(name);
  let responseLost = false;
  await page.route("**/_serverFn/**", async (route) => {
    if (!responseLost && route.request().method() === "POST") {
      responseLost = true;
      await route.fetch();
      await route.abort("failed");
      return;
    }
    await route.continue();
  });

  await page.getByRole("button", { name: "Salvar e continuar no editor" }).click();
  await expect(page.getByRole("alert")).toContainText("Seus dados foram preservados");
  await expect(page.getByLabel("Nome do produto *", { exact: true })).toHaveValue(name);

  await page.unroute("**/_serverFn/**");
  await page.getByRole("button", { name: "Salvar e continuar no editor" }).click();
  await expect(page).toHaveURL(/\/admin\/ofertas\/drf_/);
  const draftUrl = page.url();

  await gotoStable(page, "/admin/ofertas");
  await expect(page.getByText(name, { exact: true })).toHaveCount(1);
  await page.goto(draftUrl);
  await expect(page.locator("#offer-name")).toHaveValue(name);
});

test("falha de rede libera nova tentativa sem perder o formulário", async ({ page }) => {
  await createManual(page);
  await page.locator("#offer-description").fill("Dados mantidos após falha de conexão.");
  await page.route("**/_serverFn/**", async (route) => {
    if (route.request().method() === "POST") return route.abort("failed");
    return route.continue();
  });
  await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Não foi possível confirmar o salvamento" }),
  ).toContainText("Seus dados foram preservados");
  await expect(page.locator("#offer-description")).toHaveValue(
    "Dados mantidos após falha de conexão.",
  );
  await page.unroute("**/_serverFn/**");
  await page.route("**/_serverFn/**", async (route) => {
    if (route.request().method() === "GET") return route.abort("failed");
    return route.continue();
  });
  await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  await expect(page.getByText(/Rascunho v\d+ salvo com sucesso/)).toBeVisible();
  await expect(
    page.getByText("Não foi possível atualizar o painel.", { exact: false }),
  ).toBeVisible();
  await expect(page.locator("#offer-description")).toHaveValue(
    "Dados mantidos após falha de conexão.",
  );
  await page.unroute("**/_serverFn/**");
  await page.getByRole("button", { name: "Recarregar dados do painel" }).click();
  await expect(page.getByRole("button", { name: "Recarregar dados do painel" })).toHaveCount(0);
});

test("atualização concorrente preserva edição local e acusa conflito ao salvar", async ({
  page,
  context,
}) => {
  await createManual(page);
  const other = await context.newPage();
  await gotoStable(other, page.url());
  await expect(other.locator("#offer-description")).toBeVisible();
  await page.locator("#offer-description").fill("Minha alteração ainda não salva.");
  await other.locator("#offer-description").fill("Alteração de outra aba.");
  await other.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  await expect(other.getByText(/Rascunho v\d+ salvo com sucesso/)).toBeVisible();
  await page.bringToFront();
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.locator("#offer-description")).toHaveValue("Minha alteração ainda não salva.");
  await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  await expect(page.getByRole("button", { name: "Recarregar versão mais recente" })).toBeVisible();
  await expect(page.locator("#offer-description")).toHaveValue("Minha alteração ainda não salva.");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("link", { name: "Voltar à fila", exact: true }).click();
  await expect(page.locator("#offer-description")).toHaveValue("Minha alteração ainda não salva.");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Recarregar versão mais recente" }).click();
  await expect(page.locator("#offer-description")).toHaveValue("Alteração de outra aba.");
  await other.close();
});

test("entrada por Ofertas permite fechar o formulário e cadastrar", async ({ page }) => {
  await gotoStable(page, "/admin/ofertas");
  await page.getByRole("button", { name: "Nova oferta manual", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await createManual(page, "/admin/ofertas");
});
