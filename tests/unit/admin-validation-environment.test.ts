import { describe, expect, it } from "vitest";
import {
  ADMIN_VALIDATION_PROJECT,
  ADMIN_VALIDATION_URL,
  resolveAdminValidationEnvironment,
} from "../../scripts/admin-validation-environment";

describe("isolamento do ensaio administrativo remoto", () => {
  const fixture = {
    VITE_SUPABASE_URL: ADMIN_VALIDATION_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
    SUPABASE_SECRET_KEY: "sb_secret_fixture",
  };
  it("recusa produção mesmo com chaves presentes", () => {
    expect(() =>
      resolveAdminValidationEnvironment({
        ...fixture,
        VITE_SUPABASE_URL: "https://rgheplnxfngudbezgykg.supabase.co",
      }),
    ).toThrow("exclusivamente");
  });
  it("não herda a chave privada do ambiente geral", () => {
    expect(() =>
      resolveAdminValidationEnvironment({ ...fixture, SUPABASE_SECRET_KEY: "" }),
    ).toThrow(".env.admin-validation.local");
  });
  it("rejeita JWT de outro projeto ou papel sem mostrar o valor", () => {
    for (const claims of [
      { role: "anon", ref: ADMIN_VALIDATION_PROJECT },
      { role: "service_role", ref: "production" },
    ]) {
      const secret = `eyJfixture.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.fixture`;
      expect(() =>
        resolveAdminValidationEnvironment({ ...fixture, SUPABASE_SECRET_KEY: secret }),
      ).toThrow("projeto isolado");
    }
  });
  it("aceita somente a configuração explícita de homologação", () => {
    expect(resolveAdminValidationEnvironment(fixture).url).toBe(ADMIN_VALIDATION_URL);
  });
});
