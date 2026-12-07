import { afterEach, describe, expect, it, vi } from "vitest";

import { mergeFavoriteIds, shouldStoreFavoriteLocally } from "@/domain/favorites";
import {
  accountSymbolicFavoritesKey,
  readStringList,
  writeStringList,
} from "@/lib/local-preferences";

describe("favorite storage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps local and account favorites together without duplicates", () => {
    expect(mergeFavoriteIds(["live-1", "shared"], ["symbolic-1", "shared"])).toEqual([
      "symbolic-1",
      "shared",
      "live-1",
    ]);
  });

  it("keeps visitor and symbolic fallback favorites on this device", () => {
    expect(shouldStoreFavoriteLocally({ authenticated: false, symbolicFallback: false })).toBe(
      true,
    );
    expect(shouldStoreFavoriteLocally({ authenticated: true, symbolicFallback: true })).toBe(true);
  });

  it("synchronizes real catalog favorites for authenticated users", () => {
    expect(shouldStoreFavoriteLocally({ authenticated: true, symbolicFallback: false })).toBe(
      false,
    );
  });

  it("isolates local fallback favorites by authenticated account", () => {
    expect(accountSymbolicFavoritesKey("account-a")).not.toBe(
      accountSymbolicFavoritesKey("account-b"),
    );
  });

  it("persists each account's symbolic favorites under its own local key", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    });
    const accountA = accountSymbolicFavoritesKey("account-a");
    const accountB = accountSymbolicFavoritesKey("account-b");

    writeStringList(accountA, ["symbolic-test-a"]);
    expect(readStringList(accountA)).toEqual(["symbolic-test-a"]);
    expect(readStringList(accountB)).toEqual([]);

    writeStringList(accountB, ["symbolic-test-b"]);
    expect(readStringList(accountA)).toEqual(["symbolic-test-a"]);
    expect(readStringList(accountB)).toEqual(["symbolic-test-b"]);
  });
});
