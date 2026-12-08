import { describe, expect, it } from "vitest";

import {
  buildWallet,
  planBulkRedemption,
  planRedemption,
  redemptionEntry,
} from "@/domain/credits/wallet";

const quests = [
  { id: "signup", reward: 5, available: true },
  { id: "email", reward: 3, available: true },
  { id: "whatsapp", reward: 3, available: true },
  { id: "instagram", reward: 2, available: false },
] as const;

describe("carteira de créditos", () => {
  it("visitante não tem saldo nem conquistas feitas", () => {
    const wallet = buildWallet({ quests, signedIn: false, entries: [] });

    expect(wallet.balance).toBe(0);
    expect(wallet.quests.every((quest) => !quest.done)).toBe(true);
    expect(wallet.totalAvailable).toBe(11);
  });

  it("conta aberta já cumpre cadastro e e-mail", () => {
    const wallet = buildWallet({ quests, signedIn: true, entries: [] });

    expect(wallet.balance).toBe(8);
    expect(wallet.earned).toBe(8);
  });

  it("soma conquista registrada e desconta resgates", () => {
    const wallet = buildWallet({
      quests,
      signedIn: true,
      entries: ["quest:whatsapp", redemptionEntry("product:a", 2)],
    });

    expect(wallet.earned).toBe(11);
    expect(wallet.balance).toBe(9);
  });

  it("ignora conquista sem destino configurado e entradas corrompidas", () => {
    const wallet = buildWallet({
      quests,
      signedIn: true,
      entries: ["quest:instagram", "redeem:product:b:abc", "lixo"],
    });

    expect(wallet.balance).toBe(8);
  });

  it("não cobra duas vezes o mesmo item", () => {
    const entries = [redemptionEntry("coupon:x", 3)];

    expect(planRedemption({ entries, balance: 5, itemKey: "coupon:x", cost: 3 })).toEqual({
      status: "already",
    });
  });

  it("informa quanto falta quando o saldo não basta", () => {
    expect(planRedemption({ entries: [], balance: 1, itemKey: "coupon:y", cost: 3 })).toEqual({
      status: "insufficient",
      missing: 2,
    });
  });

  it("gera a nova entrada quando o saldo basta", () => {
    expect(planRedemption({ entries: [], balance: 3, itemKey: "coupon:y", cost: 3 })).toEqual({
      status: "ok",
      entry: "redeem:coupon:y:3",
    });
  });
});

describe("planBulkRedemption", () => {
  const items = [
    { itemKey: "product:a", cost: 1 },
    { itemKey: "coupon:b", cost: 3 },
  ];

  it("cobra só o que ainda não foi resgatado", () => {
    expect(planBulkRedemption({ entries: ["redeem:product:a:1"], balance: 3, items })).toEqual({
      status: "ok",
      total: 3,
      entries: ["redeem:coupon:b:3"],
    });
  });

  it("não resgata nada quando o saldo não cobre o conjunto", () => {
    expect(planBulkRedemption({ entries: [], balance: 2, items })).toEqual({
      status: "insufficient",
      total: 4,
      missing: 2,
    });
  });
});
