import { randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { expect, test, type BrowserContext, type Page, type Request } from "@playwright/test";
import { runCleanupActions } from "../../scripts/admin-validation-cleanup";
import { loadAdminValidationEnvironment } from "../../scripts/admin-validation-environment";

// Opt-in suite: authenticated sessions and real persistence, exclusively in the isolated project.
// No OTP email is sent. Only users created by this run are removed; audit/drafts remain private.
const env = loadAdminValidationEnvironment();
const admin = createClient(env.url, env.secret, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const publicClient = () =>
  createClient(env.url, env.publicKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
const prefix = `pescaoferta.com HOMOLOGACAO ${randomUUID()}`;
const password = `${randomBytes(24).toString("base64url")}aA1!`;
// Keep the app's allowlist intact. This separate-project fixture is created confirmed
// by the admin API (no email is sent) and removed afterward; no production account changes.
const ownerEmail = `owner-validation-${randomUUID()}@example.invalid`;
const memberEmail = `member-validation-${randomUUID()}@example.invalid`;
const fixtureEmails = new Set([ownerEmail, memberEmail]);
const users: string[] = [];
let ownerId = "";
let baselineProducts: unknown[] = [];
let fixturesMayExist = false;

async function findFixtureUserIds() {
  const ids = new Set(users);
  const pageSize = 1000;
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: pageSize });
    if (error) throw new Error("Não foi possível conferir as contas fixture de homologação.");
    for (const user of data.users) {
      if (user.email && fixtureEmails.has(user.email)) ids.add(user.id);
    }
    if (data.users.length < pageSize) break;
  }
  return [...ids];
}

async function operator(role: "owner" | "editor", active = true) {
  const { error } = await admin
    .from("catalog_operators")
    .upsert({ user_id: ownerId, role, active, display_name: "Operador de homologação isolada" });
  if (error) throw new Error("Não foi possível preparar o papel da fixture de homologação.");
}

async function workspace() {
  const { data, error } = await admin.rpc("admin_load_workspace", { p_actor: ownerId });
  if (error || !data) throw new Error("Não foi possível reler o workspace de homologação.");
  return data.state;
}

async function signedContext(context: BrowserContext, baseURL: string, email = ownerEmail) {
  const signed = publicClient();
  const { data, error } = await signed.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw new Error("A autenticação real da fixture não foi concluída.");
  const cookies: { name: string; value: string }[] = [];
  const serverClient = createServerClient(env.url, env.publicKey, {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: false, path: "/" },
    cookies: {
      getAll: () => [],
      setAll: (items) => {
        cookies.splice(0, cookies.length, ...items);
      },
    },
  });
  const session = await serverClient.auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
  if (session.error || cookies.length === 0)
    throw new Error("Não foi possível preparar cookies da sessão real de homologação.");
  await context.addCookies(
    cookies.map(({ name, value }) => ({
      name,
      value,
      url: baseURL,
      httpOnly: true,
      sameSite: "Lax",
      secure: false,
    })),
  );
  return signed;
}

async function manual(page: Page, name: string, loseResponse = false) {
  await page.goto("/admin/produtos");
  await page.getByRole("button", { name: "Novo rascunho manual", exact: true }).click();
  await page.getByLabel("Nome do produto *", { exact: true }).fill(name);
  if (loseResponse) {
    let intercepted = false;
    await page.route("**/_serverFn/**", async (route) => {
      if (!intercepted && route.request().method() === "POST") {
        intercepted = true;
        await route.fetch();
        return route.abort("failed");
      }
      return route.continue();
    });
  }
  await page.getByRole("button", { name: "Salvar e continuar no editor" }).click();
  if (loseResponse) {
    await expect(page.getByRole("alert")).toContainText("Seus dados foram preservados");
    await page.unroute("**/_serverFn/**");
    await page.getByRole("button", { name: "Salvar e continuar no editor" }).click();
  }
  await expect(page).toHaveURL(/\/admin\/ofertas\/drf_/);
  return page.url().split("/").pop()!;
}

test.beforeAll(async () => {
  let existingFixtureIds: string[];
  try {
    existingFixtureIds = await findFixtureUserIds();
  } catch {
    throw new Error(
      "Chave de homologação inválida ou projeto indisponível. Nenhuma fixture foi criada.",
    );
  }
  if (existingFixtureIds.length)
    throw new Error(
      "Ensaio recusado: os endereços aleatórios desta execução já existem no projeto de homologação.",
    );
  const baseline = await admin.from("products").select("id,name,current_price,status").order("id");
  if (baseline.error) throw new Error("Não foi possível registrar o catálogo anterior ao ensaio.");
  baselineProducts = baseline.data;
  // Set before the first create call so teardown can recover an ID if its response is lost.
  fixturesMayExist = true;
  for (const email of [ownerEmail, memberEmail]) {
    const result = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { admin_validation: true, full_name: "Fixture de homologação" },
    });
    if (result.error || !result.data.user)
      throw new Error("Não foi possível criar uma conta fixture sem envio de e-mail.");
    users.push(result.data.user.id);
  }
  ownerId = users[0];
  await operator("owner");
});

test.afterAll(async () => {
  if (!fixturesMayExist) return;

  const failures = await runCleanupActions([
    {
      label: "retirar produtos temporários",
      run: async () => {
        const paused = await admin
          .from("products")
          .update({ status: "paused" })
          .like("name", prefix + "%");
        if (paused.error) throw new Error("A operação falhou.");
      },
    },
  ]);

  // Keep known IDs if Auth cannot list users, then still attempt account cleanup.
  let fixtureUserIds = [...users];
  failures.push(
    ...(await runCleanupActions([
      {
        label: "localizar contas temporárias",
        run: async () => {
          fixtureUserIds = await findFixtureUserIds();
        },
      },
    ])),
  );

  if (fixtureUserIds.length) {
    failures.push(
      ...(await runCleanupActions([
        {
          label: "remover operadores temporários",
          run: async () => {
            const removed = await admin
              .from("catalog_operators")
              .delete()
              .in("user_id", fixtureUserIds);
            if (removed.error) throw new Error("A operação falhou.");
          },
        },
        ...fixtureUserIds.map((id) => ({
          label: "remover conta temporária",
          run: async () => {
            const result = await admin.auth.admin.deleteUser(id);
            if (result.error) throw new Error("A operação falhou.");
          },
        })),
      ])),
    );
  }

  failures.push(
    ...(await runCleanupActions([
      {
        label: "confirmar remoção das contas temporárias",
        run: async () => {
          const remaining = await findFixtureUserIds();
          if (remaining.length) throw new Error("A operação falhou.");
        },
      },
      {
        label: "confirmar preservação do catálogo anterior",
        run: async () => {
          const preserved = await admin
            .from("products")
            .select("id,name,current_price,status")
            .not("name", "like", prefix + "%")
            .order("id");
          if (preserved.error) throw new Error("A operação falhou.");
          expect(preserved.data).toEqual(baselineProducts);
        },
      },
    ])),
  );

  if (failures.length) {
    throw new Error(
      "Limpeza de homologação incompleta (" +
        failures.join(", ") +
        "). Revise o projeto isolado antes de repetir o ensaio.",
    );
  }
});

test("cadastro manual com sessões assinadas, publicação isolada, autorização e retirada", async ({
  browser,
  baseURL,
}) => {
  const ownerContext = await browser.newContext({ baseURL });
  const signedOwner = await signedContext(ownerContext, baseURL!);
  const page = await ownerContext.newPage();
  const firstName = `${prefix} produto A`;
  const firstId = await manual(page, firstName, true);
  const firstUrl = page.url();
  const secondId = await manual(page, `${prefix} produto B`);
  expect(secondId).not.toBe(firstId);
  expect(
    (await workspace()).drafts.filter(
      (d: { payload: { name: string } }) => d.payload.name === firstName,
    ),
  ).toHaveLength(1);

  // A different browser session must reopen the incomplete draft from Supabase, not local state.
  await ownerContext.close();
  const freshContext = await browser.newContext({ baseURL });
  await signedContext(freshContext, baseURL!);
  const fresh = await freshContext.newPage();
  await fresh.goto(firstUrl);
  await expect(fresh.locator("#offer-name")).toHaveValue(firstName);
  await expect(fresh.locator("#offer-current-price")).toHaveValue("");

  const concurrent = await freshContext.newPage();
  await concurrent.goto(firstUrl);
  await expect(concurrent.locator("#offer-description")).toBeVisible();
  await fresh.locator("#offer-description").fill("Alteração ainda não salva.");
  await concurrent.locator("#offer-description").fill("Descrição controlada para homologação.");
  await concurrent.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  await expect(concurrent.getByText(/Rascunho v\d+ salvo com sucesso/)).toBeVisible();
  await fresh.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  await expect(fresh.getByRole("button", { name: "Recarregar versão mais recente" })).toBeVisible();
  await expect(fresh.locator("#offer-description")).toHaveValue("Alteração ainda não salva.");
  fresh.once("dialog", (dialog) => dialog.accept());
  await fresh.getByRole("button", { name: "Recarregar versão mais recente" }).click();
  await expect(fresh.locator("#offer-description")).toHaveValue(
    "Descrição controlada para homologação.",
  );
  await concurrent.close();

  await fresh.locator("#offer-store").selectOption("str_amazon");
  await fresh.locator("#offer-category").selectOption("eletronicos");
  await fresh.locator("#offer-current-price").fill("50");
  const fixtureUrl = `https://www.amazon.com.br/dp/PESCAOFERTA-VALIDATION-${firstId}`;
  await fresh.locator("#offer-source-url").fill(fixtureUrl);
  await fresh.locator("#offer-destination-url").fill(fixtureUrl);
  await fresh
    .locator("#offer-permission")
    .fill("Fixture própria, exclusivamente no projeto de homologação; sem oferta comercial.");
  await fresh.locator("#admin-media-url").fill("https://toliso-economizai.netlify.app/favicon.png");
  await fresh.getByRole("button", { name: "Adicionar URL", exact: true }).click();
  await fresh.getByLabel(/Confirmo que a imagem tem permissão de uso editorial/).check();
  await fresh.getByRole("button", { name: "+3 dias", exact: true }).click();
  await fresh.getByRole("button", { name: "Salvar rascunho", exact: true }).click();
  await expect(fresh.getByText(/Rascunho v\d+ salvo com sucesso/)).toBeVisible();
  await fresh.reload();
  await expect(fresh.locator("#offer-current-price")).toHaveValue("50");
  await fresh
    .getByRole("button", { name: /Revisar/ })
    .last()
    .click();
  const review = fresh.getByRole("dialog", { name: "Revisão comercial da oferta" });
  for (const check of await review.locator('input[type="checkbox"]').all()) await check.check();
  await review.getByRole("button", { name: /Confirmar conferência/ }).click();
  await expect(review.getByText(/Conferido para v/)).toBeVisible();

  let publishRequest: { url: string; body: string; contentType: string } | null = null;
  const record = (request: Request) => {
    if (request.method() === "POST" && request.url().includes("/_serverFn/")) {
      publishRequest = {
        url: request.url(),
        body: request.postData() ?? "",
        contentType: request.headers()["content-type"],
      };
    }
  };
  fresh.on("request", record);
  await review.getByRole("button", { name: /Publicar na vitrine/ }).click();
  await expect(fresh.getByText(/Oferta publicada com sucesso/)).toBeVisible();
  fresh.off("request", record);
  const publishedDraft = (await workspace()).drafts.find((d: { id: string }) => d.id === firstId);
  const publicId = publishedDraft.publicId as string;
  expect(publicId).toBeTruthy();
  const visible = await publicClient()
    .from("products")
    .select("id,current_price")
    .eq("id", publicId);
  expect(visible.data).toEqual([{ id: publicId, current_price: 50 }]);

  // The same signed session must immediately lose owner capabilities when the role changes.
  await operator("editor");
  const captured = publishRequest as { url: string; body: string; contentType: string } | null;
  if (!captured) throw new Error("A chamada real de publicação não foi observada.");
  const replay = await fresh.request.post(captured.url, {
    data: captured.body,
    headers: { "content-type": captured.contentType, origin: baseURL! },
  });
  expect(await replay.text()).toContain("forbidden");
  const direct = await signedOwner.rpc("admin_load_workspace", { p_actor: ownerId });
  expect(direct.error).not.toBeNull();
  await operator("owner", false);
  await fresh.reload();
  await expect(
    fresh.getByRole("heading", { name: /Sua conta não possui acesso operacional/ }),
  ).toBeVisible();
  await operator("owner");

  const memberContext = await browser.newContext({ baseURL });
  await signedContext(memberContext, baseURL!, memberEmail);
  const member = await memberContext.newPage();
  await member.goto("/admin");
  await expect(
    member.getByRole("heading", { name: /Sua conta não possui acesso operacional/ }),
  ).toBeVisible();
  await memberContext.close();
  const anonymous = await browser.newContext({ baseURL });
  const visitor = await anonymous.newPage();
  await visitor.goto("/admin");
  await expect(visitor).toHaveURL(/\/admin\/login/);
  await anonymous.close();

  await fresh.goto("/admin/ofertas");
  await fresh.getByRole("button", { name: /Catálogo publicado/ }).click();
  await fresh.getByRole("checkbox", { name: `Selecionar ${firstName}`, exact: true }).check();
  await fresh.getByRole("button", { name: "Pausar selecionadas", exact: true }).click();
  await expect
    .poll(async () => (await publicClient().from("products").select("id").eq("id", publicId)).data)
    .toEqual([]);
  const persisted = await workspace();
  expect(persisted.publishedOffers.find((o: { id: string }) => o.id === publicId).status).toBe(
    "paused",
  );
  expect(
    persisted.events.some(
      (e: { entityId: string; action: string }) => e.entityId === publicId && e.action === "paused",
    ),
  ).toBe(true);
  await freshContext.close();
});
