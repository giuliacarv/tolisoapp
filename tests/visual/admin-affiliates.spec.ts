import { expect, test, type Page } from "@playwright/test";
import { gotoInteractive } from "./utils/stabilize";

const settingsPath = "/admin/configuracoes?secao=afiliados";

test.beforeEach(async ({ page, baseURL }) => {
  await page
    .context()
    .addCookies([{ name: "pescaoferta_local_admin_role", value: "owner", url: baseURL! }]);
});

async function openDraft(page: Page, name: string) {
  await gotoInteractive(page, "/admin/produtos");
  await page
    .getByRole("button", { name: /cadastro manual|novo produto|novo rascunho|cadastrar produto/i })
    .first()
    .click();
  const dialog = page.getByRole("dialog", { name: "Novo rascunho manual" });
  await dialog.getByLabel(/nome do produto/i).fill(name);
  await dialog.getByRole("button", { name: /continuar|criar rascunho/i }).click();
  await expect(page).toHaveURL(/\/admin\/ofertas\/drf_/);
}

test("Shopee no sandbox: configuração mascarada, auto, falha, rascunho e recarga", async ({
  page,
}, testInfo) => {
  const shopId = testInfo.project.name === "mobile" ? "7201" : "7101";
  const shopeeOrigin = `https://shopee.com.br/product/${shopId}/9101`;
  const changedOrigin = `https://shopee.com.br/product/${shopId}/9102`;
  await gotoInteractive(page, settingsPath);
  const shopee = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Shopee Afiliados", exact: true }) });
  await expect(shopee.getByText(/Integração sem configuração/)).toBeVisible();
  const register = shopee.getByRole("button", { name: "Cadastrar loja no catálogo" });
  if (await register.isVisible()) {
    await register.click();
    await expect(shopee.getByText("Loja atualizada.", { exact: true })).toBeVisible();
  }
  await shopee.getByLabel("App ID", { exact: true }).fill("123");
  await shopee.getByLabel("App Secret", { exact: true }).fill("fixture-only-no-live-key");
  await shopee.getByRole("switch", { name: "Habilitar geração após teste de conexão" }).click();
  await shopee.getByRole("button", { name: "Salvar configuração Shopee" }).click();
  await expect(shopee.getByText("Configuração salva.", { exact: true })).toBeVisible();
  await expect(shopee.getByLabel("App Secret", { exact: true })).toHaveValue("");
  await shopee.getByLabel("URL original para testar Shopee").fill(shopeeOrigin);
  await shopee.getByRole("button", { name: "Testar conexão" }).click();
  await expect(shopee.getByText("A API da Shopee retornou um link oficial.")).toBeVisible();
  await expect(shopee.getByText(/Automação habilitada/)).toBeVisible();

  await openDraft(page, `Shopee fixture ${testInfo.project.name}`);
  await page.getByLabel(/URL original do produto/i).fill(shopeeOrigin);
  await page.getByRole("button", { name: "Selecionar Shopee", exact: true }).click();
  await expect(page.getByLabel("URL afiliada", { exact: true })).toHaveValue(
    "https://s.shopee.com.br/fixture9101",
  );
  await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  await expect(page.getByText(/Rascunho v\d+ salvo com sucesso/)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("URL afiliada", { exact: true })).toHaveValue(
    "https://s.shopee.com.br/fixture9101",
  );

  await page.getByLabel(/URL original do produto/i).fill(changedOrigin);
  await expect(page.getByLabel("URL afiliada", { exact: true })).toHaveValue("");
  await expect(page.getByText(/Shopee recusou a solicitação/)).toBeVisible();
  await page.getByRole("button", { name: "Salvar rascunho sem gerar link" }).click();
  await expect(page.getByText(/Rascunho v\d+ salvo com sucesso/)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/URL original do produto/i)).toHaveValue(changedOrigin);
  await expect(page.getByLabel("URL afiliada", { exact: true })).toHaveValue("");

  await gotoInteractive(page, settingsPath);
  await shopee.getByRole("button", { name: "Remover credenciais Shopee" }).click();
  await expect(shopee.getByText(/Integração sem configuração/)).toBeVisible();
});

test("Mercado Livre: teste separado, troca de loja, link manual e desativação", async ({
  page,
}, testInfo) => {
  const itemSuffix = testInfo.project.name === "mobile" ? "7201" : "7101";
  const mlOrigin = `https://www.mercadolivre.com.br/fixture/p/MLB${itemSuffix}9103?pdp_filters=item_id:MLB${itemSuffix}9104`;
  await gotoInteractive(page, settingsPath);
  const mercado = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Mercado Livre Afiliados", exact: true }) });
  await expect(mercado.getByLabel("Matt Word")).toHaveValue("giuliajca");
  await expect(
    mercado.getByRole("switch", { name: "Habilitar geração automática após homologação" }),
  ).toBeDisabled();
  const domains = mercado.getByRole("button", { name: "Configurar domínios de afiliação da loja" });
  if (await domains.isVisible()) {
    await domains.click();
    await expect(mercado.getByText("Loja atualizada.", { exact: true })).toBeVisible();
  }
  await mercado.getByLabel("URL original para testar Mercado Livre").fill(mlOrigin);
  await mercado.getByRole("button", { name: "Testar conversão" }).click();
  await expect(mercado.getByLabel("Link resultante")).toHaveValue(
    /matt_word=giuliajca&matt_tool=13730542/,
  );

  await openDraft(page, `Mercado Livre fixture ${testInfo.project.name}`);
  const marketplace = page.getByLabel(/origem do produto \/ marketplace/i);
  await marketplace.selectOption("str_amazon");
  await page.getByLabel(/URL original do produto/i).fill(mlOrigin);
  await page.getByRole("button", { name: "Selecionar Mercado Livre", exact: true }).click();
  await expect(page.getByText(/Homologação pendente/)).toBeVisible();
  await page.getByRole("button", { name: "Gerar URL para teste" }).click();
  await expect(page.getByLabel("URL parametrizada para teste")).toHaveValue(/matt_word=giuliajca/);
  await expect(page.getByLabel("URL afiliada", { exact: true })).toHaveValue("");
  await page.getByLabel("URL afiliada", { exact: true }).fill("https://meli.la/official-fixture");
  await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  await expect(page.getByText(/Rascunho v\d+ salvo com sucesso/)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("URL afiliada", { exact: true })).toHaveValue(
    "https://meli.la/official-fixture",
  );

  await page.getByLabel("Modalidade").selectOption("none");
  await page.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  await expect(page.getByText(/Rascunho v\d+ salvo com sucesso/)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Modalidade")).toHaveValue("none");

  await gotoInteractive(page, settingsPath);
  await mercado.getByRole("radio", { name: "Todas as ofertas existentes" }).check();
  await expect(
    mercado.getByRole("button", { name: "Preparar atualização de links" }),
  ).toBeDisabled();
  await mercado.getByRole("radio", { name: "Selecionar ofertas existentes" }).check();
  await mercado
    .getByLabel(`Mercado Livre fixture ${testInfo.project.name}`, { exact: true })
    .check();
  await expect(mercado.getByText(/1 oferta\(s\) no alcance/)).toBeVisible();
  await mercado.getByRole("radio", { name: "Somente novas ofertas" }).check();
  await expect(mercado.getByRole("button", { name: "Preparar atualização de links" })).toHaveCount(
    0,
  );
  await mercado.getByRole("switch", { name: "Habilitar integração Mercado Livre" }).click();
  await mercado.getByRole("button", { name: "Salvar configuração Mercado Livre" }).click();
  await expect(mercado.getByText(/Integração desabilitada/)).toBeVisible();
  await mercado.getByRole("switch", { name: "Habilitar integração Mercado Livre" }).click();
  await mercado.getByRole("button", { name: "Salvar configuração Mercado Livre" }).click();
  await expect(mercado.getByText(/Homologação pendente/)).toBeVisible();
});
