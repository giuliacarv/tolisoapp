import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-start/server")>()),
  getCookie: vi.fn(() => "owner"),
}));
vi.mock("@/services/account.server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/account.server")>()),
  accountConfiguration: vi.fn(() => ({ kind: "missing" as const })),
}));

import { saveAdminCouponOp } from "@/services/admin-operations.server";
import {
  mutateOperationsState,
  readOperationsState,
  setLocalStatePathForTests,
} from "@/services/admin-store.server";

const input = {
  storeId: "str_amazon",
  title: "Cupom de validação",
  description: "Teste isolado da validação do servidor",
  code: "",
  isAutomaticOffer: false,
  discountType: "percentage" as const,
  discountValue: 10,
  minimumPurchase: null,
  expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  terms: "",
  destinationUrl: "",
  sourceUrl: "",
  status: "draft" as const,
  markValidatedNow: false,
};

describe("Validação de cupom no servidor", () => {
  let temporaryDirectory: string;

  beforeEach(async () => {
    process.env.ADMIN_LOCAL_SANDBOX = "true";
    temporaryDirectory = await mkdtemp(join(tmpdir(), "pescaoferta-admin-coupon-validation-"));
    setLocalStatePathForTests(join(temporaryDirectory, "operations.json"));
    await mutateOperationsState((state) => {
      state.coupons = [];
      state.couponDrafts = [];
      state.events = [];
    });
  });

  afterEach(async () => {
    setLocalStatePathForTests(null);
    vi.unstubAllEnvs();
    await rm(temporaryDirectory, { recursive: true, force: true });
  });

  it("rejeita rascunho manual sem código, como o formulário", async () => {
    const result = await saveAdminCouponOp({
      ...input,
      requestId: "00000000-0000-4000-8000-000000000010",
    });

    expect(result.kind).toBe("validation");
    if (result.kind === "validation") expect(result.message).toContain("código");
    expect((await readOperationsState()).coupons).toHaveLength(0);
  });

  it("aceita benefício automático sem código", async () => {
    const result = await saveAdminCouponOp({
      ...input,
      isAutomaticOffer: true,
      requestId: "00000000-0000-4000-8000-000000000011",
    });

    expect(result.kind).toBe("ok");
    if (result.kind === "ok") expect(result.data.code).toBe("");
    expect((await readOperationsState()).coupons).toHaveLength(1);
  });
});
