import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";

vi.mock("@tanstack/react-start/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-start/server")>()),
  getCookie: vi.fn(() => "owner"),
}));
vi.mock("@/services/account.server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/account.server")>()),
  accountConfiguration: vi.fn(() => ({ kind: "missing" as const })),
}));

import {
  clearAiProviderConfigOp,
  getWorkspaceSnapshotOp,
  saveAiGlobalSettingsOp,
  saveAiProviderConfigOp,
  testAiConnectionOp,
} from "@/services/admin-operations.server";
import { createInitialLocalState, setLocalStatePathForTests } from "@/services/admin-store.server";
import { clearRuntimeAiHealthForTests } from "@/services/extraction/ai-enrichment.server";
import {
  decryptAiSecret,
  encryptAiSecret,
  validateProviderBaseUrlInput,
  validateAiProviderPricingInput,
} from "@/services/extraction/ai-secrets.server";

describe("Gestão de API keys de LLM no painel (/admin/ia)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    setLocalStatePathForTests(null);
    clearRuntimeAiHealthForTests();
  });

  it("salva, criptografa, altera e remove API key pelo painel sem expor segredo ao navegador nem no disco", async () => {
    const dir = await mkdtemp(join(tmpdir(), "toliso-ai-keys-"));
    const statePath = join(dir, "operations.json");
    try {
      vi.stubEnv("ADMIN_LOCAL_SANDBOX", "true");
      // Isola o teste das chaves de IA presentes no ambiente de quem o executa.
      for (const name of [
        "GEMINI_API_KEY",
        "GROQ_API_KEY",
        "CEREBRAS_API_KEY",
        "OPENROUTER_API_KEY",
        "MISTRAL_API_KEY",
        "OPENAI_API_KEY",
        "OLLAMA_API_KEY",
        "OLLAMA_BASE_URL",
        "AI_API_KEY",
        "AI_BASE_URL",
        "ADMIN_AI_ENRICHMENT_ENABLED",
        "AI_PROVIDER",
      ]) {
        vi.stubEnv(name, "");
      }
      setLocalStatePathForTests(statePath);

      const initialKey = "AIzaSyPanelTestKey000011112222";
      const updatedKey = "AIzaSyPanelUpdatedKey999988887777";

      // 1. Não permite ativar IA antes de configurar um provedor
      const enableWithoutKey = await saveAiGlobalSettingsOp({ enabled: true });
      expect(enableWithoutKey.kind).toBe("validation");

      // 2. Insere API key no painel (sem ativar automaticamente)
      const saveResult = await saveAiProviderConfigOp({
        providerId: "gemini",
        apiKey: initialKey,
        model: "gemini-3.5-flash-lite",
        pricingMode: "free",
        setAsActive: true,
      });
      expect(saveResult.kind).toBe("ok");
      if (saveResult.kind !== "ok") throw new Error("save failed");
      expect(saveResult.data.aiStatus.available).toBe(true);
      expect(saveResult.data.aiStatus.enabled).toBe(false);
      expect(saveResult.data.aiStatus.provider).toBe("gemini");

      const geminiEntry = saveResult.data.aiStatus.catalog.find((p) => p.id === "gemini");
      expect(geminiEntry?.configured).toBe(true);
      expect(geminiEntry?.configSource).toBe("panel");
      expect(geminiEntry?.hasPanelConfig).toBe(true);

      const connectionWhileDisabled = await testAiConnectionOp(
        "gemini",
        async () =>
          new Response(
            JSON.stringify({
              candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          ),
      );
      expect(connectionWhileDisabled.kind).toBe("ok");
      const disabledSnapshot = await getWorkspaceSnapshotOp();
      expect(disabledSnapshot.kind).toBe("ok");
      if (disabledSnapshot.kind === "ok") {
        expect(disabledSnapshot.data.aiStatus.enabled).toBe(false);
      }

      // 3. Disco e snapshot nunca contêm a chave em texto claro
      const rawFile = await readFile(statePath, "utf8");
      expect(rawFile).not.toContain(initialKey);
      expect(rawFile).toContain("enc:v1:");

      const snapshotRes = await getWorkspaceSnapshotOp();
      expect(snapshotRes.kind).toBe("ok");
      if (snapshotRes.kind !== "ok") throw new Error("snapshot failed");
      const serializedSnapshot = JSON.stringify(snapshotRes.data);
      expect(serializedSnapshot).not.toContain(initialKey);
      expect(serializedSnapshot).not.toContain("enc:v1:");
      expect(snapshotRes.data.operator.aiAvailable).toBe(true);
      expect(snapshotRes.data.operator.aiEnabled).toBe(false);

      // 4. Ativa explicitamente no painel e testa conexão com a chave inicial
      const enableRes = await saveAiGlobalSettingsOp({ enabled: true });
      expect(enableRes.kind).toBe("ok");

      let sentApiKey = "";
      const mockFetch: typeof fetch = async (_url, init) => {
        const headers = (init?.headers ?? {}) as Record<string, string>;
        sentApiKey = headers["x-goog-api-key"] ?? "";
        return new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      };

      const test1 = await testAiConnectionOp("gemini", mockFetch);
      expect(test1.kind).toBe("ok");
      if (test1.kind === "ok") expect(test1.data.ok).toBe(true);
      expect(sentApiKey).toBe(initialKey);

      // 5. Atualiza apenas o modelo mantendo a chave existente
      const modelOnlyUpdate = await saveAiProviderConfigOp({
        providerId: "gemini",
        model: "gemini-3.8-flash",
      });
      expect(modelOnlyUpdate.kind).toBe("ok");
      if (modelOnlyUpdate.kind === "ok") {
        expect(modelOnlyUpdate.data.aiStatus.model).toBe("gemini-3.8-flash");
      }

      // 6. Substitui a API key por uma nova (e confirma que tem prioridade sobre env var)
      vi.stubEnv("GEMINI_API_KEY", "AIzaEnvVarShouldBeOverriddenByPanel");
      const replaceRes = await saveAiProviderConfigOp({
        providerId: "gemini",
        apiKey: updatedKey,
        model: "gemini-3.5-flash-lite",
      });
      expect(replaceRes.kind).toBe("ok");

      const test2 = await testAiConnectionOp("gemini", mockFetch);
      expect(test2.kind).toBe("ok");
      expect(sentApiKey).toBe(updatedKey);

      // 7. Remove configuração do painel -> volta a usar env var
      const clearRes = await clearAiProviderConfigOp("gemini");
      expect(clearRes.kind).toBe("ok");
      if (clearRes.kind === "ok") {
        const afterClear = clearRes.data.aiStatus.catalog.find((p) => p.id === "gemini");
        expect(afterClear?.configured).toBe(true);
        expect(afterClear?.configSource).toBe("env");
        expect(afterClear?.hasPanelConfig).toBe(false);
      }
    } finally {
      setLocalStatePathForTests(null);
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("persiste modelo e tarifas atuais do OpenAI associados à mesma configuração", async () => {
    const dir = await mkdtemp(join(tmpdir(), "toliso-ai-openai-pricing-"));
    const statePath = join(dir, "operations.json");
    try {
      vi.stubEnv("ADMIN_LOCAL_SANDBOX", "true");
      vi.stubEnv("OPENAI_API_KEY", "");
      vi.stubEnv("OPENAI_MODEL", "");
      vi.stubEnv("AI_PROVIDER", "");
      setLocalStatePathForTests(statePath);

      const saved = await saveAiProviderConfigOp({
        providerId: "openai",
        apiKey: "sk-openai-panel-test-key",
        model: "gpt-6.2-sol",
        pricingMode: "paid",
        inputPricePerMillionUsd: "2",
        outputPricePerMillionUsd: "10",
      });

      expect(saved.kind).toBe("ok");
      if (saved.kind !== "ok") throw new Error("OpenAI config save failed");

      const openAiEntry = saved.data.aiStatus.catalog.find((provider) => provider.id === "openai");
      expect(openAiEntry?.configured).toBe(true);
      expect(openAiEntry?.configSource).toBe("panel");
      expect(openAiEntry?.defaultModel).toBe("gpt-6.2-sol");
      expect(openAiEntry?.pricingConfigured).toBe(true);
      expect(openAiEntry?.tier).toBe("paid");
      expect(openAiEntry?.inputPricePerMillionUsd).toBe(2);
      expect(openAiEntry?.outputPricePerMillionUsd).toBe(10);

      const snapshot = await getWorkspaceSnapshotOp();
      expect(snapshot.kind).toBe("ok");
      if (snapshot.kind === "ok") {
        const savedOpenAi = snapshot.data.aiStatus.catalog.find(
          (provider) => provider.id === "openai",
        );
        expect(savedOpenAi?.defaultModel).toBe("gpt-6.2-sol");
        expect(savedOpenAi?.pricingConfigured).toBe(true);
      }
    } finally {
      setLocalStatePathForTests(null);
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("valida endpoints custom e ollama contra SSRF e criptografa URL customizada", async () => {
    expect(validateProviderBaseUrlInput("custom", "http://api.example.com/v1").ok).toBe(false);
    expect(validateProviderBaseUrlInput("custom", "https://127.0.0.1/v1").ok).toBe(false);
    expect(validateProviderBaseUrlInput("custom", "https://169.254.169.254/latest").ok).toBe(false);
    expect(validateProviderBaseUrlInput("custom", "https://user:pass@api.example.com/v1").ok).toBe(
      false,
    );
    expect(validateProviderBaseUrlInput("custom", "https://models.example.com/v1").ok).toBe(true);

    expect(validateProviderBaseUrlInput("ollama", "http://127.0.0.1:11434/v1").ok).toBe(true);
    expect(validateProviderBaseUrlInput("ollama", "http://localhost:11434/v1").ok).toBe(true);
    expect(validateProviderBaseUrlInput("ollama", "http://169.254.169.254/v1").ok).toBe(false);
    expect(validateProviderBaseUrlInput("ollama", "http://remote.example.com/v1").ok).toBe(false);

    const dir = await mkdtemp(join(tmpdir(), "toliso-ai-custom-"));
    const statePath = join(dir, "operations.json");
    try {
      vi.stubEnv("ADMIN_LOCAL_SANDBOX", "true");
      setLocalStatePathForTests(statePath);

      const secretUrl = "https://models.private-gateway.example/v1";
      const secretKey = "sk-custom-panel-secret-999";
      const res = await saveAiProviderConfigOp({
        providerId: "custom",
        baseUrl: secretUrl,
        apiKey: secretKey,
        model: "meu-modelo-v1",
        pricingMode: "paid",
        inputPricePerMillionUsd: "0.25",
        outputPricePerMillionUsd: "1.5",
      });
      expect(res.kind).toBe("ok");

      const rawDisk = await readFile(statePath, "utf8");
      expect(rawDisk).not.toContain(secretUrl);
      expect(rawDisk).not.toContain(secretKey);

      const snap = await getWorkspaceSnapshotOp();
      expect(snap.kind).toBe("ok");
      if (snap.kind === "ok") {
        const serialized = JSON.stringify(snap.data);
        expect(serialized).not.toContain(secretUrl);
        expect(serialized).not.toContain(secretKey);
        const customEntry = snap.data.aiStatus.catalog.find((p) => p.id === "custom");
        expect(customEntry?.configured).toBe(true);
        expect(customEntry?.configSource).toBe("panel");
        expect(customEntry?.pricingConfigured).toBe(true);
        expect(customEntry?.tier).toBe("paid");
        expect(customEntry?.inputPricePerMillionUsd).toBe(0.25);
        expect(customEntry?.outputPricePerMillionUsd).toBe(1.5);
      }

      const changedModelWithoutNewRates = await saveAiProviderConfigOp({
        providerId: "custom",
        model: "outro-model-v2",
      });
      expect(changedModelWithoutNewRates.kind).toBe("validation");
    } finally {
      setLocalStatePathForTests(null);
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("bloqueia o teste pago quando a reserva pelo teto de tokens excede o orçamento local", async () => {
    const dir = await mkdtemp(join(tmpdir(), "toliso-ai-budget-"));
    const statePath = join(dir, "operations.json");
    try {
      vi.stubEnv("ADMIN_LOCAL_SANDBOX", "true");
      vi.stubEnv("ADMIN_AI_DAILY_BUDGET_USD", "1");
      vi.stubEnv("ADMIN_AI_MAX_CALLS_PER_DAY", "100");
      vi.stubEnv("ADMIN_AI_CALL_RESERVE_USD", "0.02");
      vi.stubEnv("ADMIN_AI_ENRICHMENT_ENABLED", "true");
      vi.stubEnv("AI_BASE_URL", "");
      vi.stubEnv("AI_API_KEY", "");
      vi.stubEnv("AI_PROVIDER", "");
      setLocalStatePathForTests(statePath);

      const saved = await saveAiProviderConfigOp({
        providerId: "custom",
        baseUrl: "https://models.example/v1",
        model: "modelo-caro",
        pricingMode: "paid",
        inputPricePerMillionUsd: "1000000",
        outputPricePerMillionUsd: "1000000",
        setAsActive: true,
      });
      expect(saved.kind).toBe("ok");

      let called = false;
      const result = await testAiConnectionOp("custom", async () => {
        called = true;
        return new Response("{}", { status: 200 });
      });

      expect(result.kind).toBe("validation");
      expect(called).toBe(false);
    } finally {
      setLocalStatePathForTests(null);
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("falha com segurança se chave de criptografia mudar (retorna null em vez de lançar erro)", async () => {
    vi.stubEnv("ADMIN_SECRETS_ENCRYPTION_KEY", "master-secret-alpha-0123456789abcdef");
    const cipher = await encryptAiSecret("sk-super-secret-value", null);
    expect(cipher.startsWith("enc:v1:")).toBe(true);
    expect(await decryptAiSecret(cipher, null)).toBe("sk-super-secret-value");

    vi.stubEnv("ADMIN_SECRETS_ENCRYPTION_KEY", "master-secret-beta-different-key-999");
    expect(await decryptAiSecret(cipher, null)).toBeNull();
  });

  it("valida tarifa paga e recusa classificar modelo OpenRouter pago como gratuito", () => {
    expect(
      validateAiProviderPricingInput({
        providerId: "openai",
        model: "gpt-modelo-v2",
        pricingMode: "paid",
        inputPricePerMillionUsd: "0.12",
        outputPricePerMillionUsd: "0.44",
      }).ok,
    ).toBe(true);
    expect(
      validateAiProviderPricingInput({
        providerId: "openai",
        model: "gpt-modelo-v2",
        pricingMode: "paid",
        inputPricePerMillionUsd: "0",
        outputPricePerMillionUsd: "0",
      }).ok,
    ).toBe(false);
    expect(
      validateAiProviderPricingInput({
        providerId: "openrouter",
        model: "anthropic/modelo-pago",
        pricingMode: "free",
        inputPricePerMillionUsd: "",
        outputPricePerMillionUsd: "",
      }).ok,
    ).toBe(false);
    expect(
      validateAiProviderPricingInput({
        providerId: "openrouter",
        model: "meta-llama/modelo:free",
        pricingMode: "free",
        inputPricePerMillionUsd: "",
        outputPricePerMillionUsd: "",
      }).ok,
    ).toBe(true);
  });

  it("bloqueia alteração de aiConfig por perfil editor no RPC admin_commit_workspace", async () => {
    const ownerId = "00000000-0000-4000-8000-000000000011";
    const editorId = "00000000-0000-4000-8000-000000000012";
    const db = new PGlite();
    try {
      await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
        CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
        CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
        GRANT USAGE ON SCHEMA public TO anon,authenticated,service_role;
        INSERT INTO auth.users VALUES('${ownerId}'),('${editorId}');`);
      await db.exec(await readFile("db/schema.sql", "utf8"));
      await db.exec(await readFile("db/admin-workspace.sql", "utf8"));
      await db.exec(
        `INSERT INTO public.catalog_operators(user_id,role,active) VALUES('${ownerId}','owner',true),('${editorId}','editor',true);`,
      );

      const base = createInitialLocalState();
      await db.exec("SET ROLE service_role");
      await db.query("SELECT public.admin_commit_workspace($1::uuid,$2::bigint,$3::jsonb)", [
        ownerId,
        0,
        JSON.stringify(base),
      ]);

      const withAiConfig = {
        ...base,
        aiConfig: {
          activeProvider: "gemini",
          enabled: true,
          providers: {
            gemini: {
              encryptedApiKey: "enc:v1:abc:def:ghi",
              updatedAt: new Date().toISOString(),
            },
          },
        },
      };

      await expect(
        db.query("SELECT public.admin_commit_workspace($1::uuid,$2::bigint,$3::jsonb)", [
          editorId,
          1,
          JSON.stringify(withAiConfig),
        ]),
      ).rejects.toThrow(/OWNER_REQUIRED/);

      // Owner consegue gravar normalmente
      const ok = await db.query(
        "SELECT public.admin_commit_workspace($1::uuid,$2::bigint,$3::jsonb)",
        [ownerId, 1, JSON.stringify(withAiConfig)],
      );
      expect(ok.rows).toHaveLength(1);
      await db.exec("RESET ROLE");
    } finally {
      await db.close();
    }
  }, 30_000);
});
