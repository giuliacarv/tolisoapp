import { describe, expect, it } from "vitest";
import { safeAccountReturn, registrationSchema, passwordSchema } from "../../src/domain/account";

describe("account return destinations", () => {
  it.each([
    "https://attacker.test/",
    "//attacker.test/",
    "/\\attacker.test",
    "/\n/attacker.test",
    null,
    "javascript:alert(1)",
  ])("rejects unsafe destination %s", (value) => {
    expect(safeAccountReturn(value)).toBe("/minha-conta");
  });
  it("preserves an internal path and query", () => {
    expect(safeAccountReturn("/ofertas/fone?from=favorites#details")).toBe(
      "/ofertas/fone?from=favorites#details",
    );
  });
});

describe("server account validation", () => {
  const valid = {
    email: "user@example.com",
    password: "long-enough-password",
    fullName: "Pessoa",
    acceptTerms: true,
  };
  it("requires explicit terms acceptance and a nonblank name", () => {
    expect(registrationSchema.safeParse({ ...valid, acceptTerms: false }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...valid, fullName: "   " }).success).toBe(false);
    expect(registrationSchema.parse(valid).fullName).toBe("Pessoa");
  });
  it("enforces the password rule on the server", () => {
    expect(passwordSchema.safeParse("short").success).toBe(false);
    expect(passwordSchema.safeParse("a".repeat(129)).success).toBe(false);
  });
});
