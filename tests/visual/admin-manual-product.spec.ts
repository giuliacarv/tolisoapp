import { expect, test, type Page } from "@playwright/test";
import { gotoStable } from "./utils/stabilize";

test.beforeEach(async ({ page, baseURL }) => {
  await page.context().addCookies([
    {
      name: "toliso_local_admin_role",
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
    path: `_bmad-output/specs/ECO-P1-04-admin/visualizations/manual-dialog-${test.info().project.name}.png`,
  });
  await page.getByRole("button", { name: "Salvar e continuar no editor" }).click();
  await expect(page).toHaveURL(/\/admin\/ofertas\/drf_/);
  await expect(page.locator("#offer-name")).toHaveValue(name);
  await expect(page.locator("#offer-current-price")).toHaveValue("89.9");
  return name;
}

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
    path: `_bmad-output/specs/ECO-P1-04-admin/visualizations/manual-editor-${test.info().project.name}.png`,
    fullPage: true,
  });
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
