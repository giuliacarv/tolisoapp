import { describe, expect, it } from "vitest";
import { accountDeletionSchema } from "../../src/domain/account";

describe("account deletion confirmation", () => {
  it("accepts a valid reauthentication code and the exact confirmation phrase", () => {
    expect(
      accountDeletionSchema.safeParse({
        token: "123456",
        confirmation: "EXCLUIR MINHA CONTA",
      }).success,
    ).toBe(true);
  });

  it("rejects a malformed code or a different confirmation phrase", () => {
    expect(
      accountDeletionSchema.safeParse({
        token: "12345",
        confirmation: "EXCLUIR MINHA CONTA",
      }).success,
    ).toBe(false);
    expect(
      accountDeletionSchema.safeParse({ token: "123456", confirmation: "EXCLUIR" }).success,
    ).toBe(false);
  });
});
