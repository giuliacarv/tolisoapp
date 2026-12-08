import { describe, expect, it, vi } from "vitest";
import { runCleanupActions } from "../../scripts/admin-validation-cleanup";

describe("limpeza do ensaio remoto do admin", () => {
  it("continua a remoção de fixtures mesmo quando uma etapa anterior falha", async () => {
    const removeAccounts = vi.fn(async () => {});

    const failures = await runCleanupActions([
      {
        label: "retirar produtos temporários",
        run: async () => {
          throw new Error("detalhe remoto não deve sair deste escopo");
        },
      },
      { label: "remover contas temporárias", run: removeAccounts },
    ]);

    expect(failures).toEqual(["retirar produtos temporários"]);
    expect(removeAccounts).toHaveBeenCalledOnce();
  });
});
