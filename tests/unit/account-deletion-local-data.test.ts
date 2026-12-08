import { afterEach, describe, expect, it, vi } from "vitest";
import { accountSymbolicFavoritesKey, GUEST_FAVORITES_KEY } from "../../src/lib/local-preferences";
import { getAccountToolsStorageKey } from "../../src/lib/account-local-tools";
import { clearAccountLocalData } from "../../src/lib/account-deletion-client";

describe("local account data cleanup", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("removes only the deleted account's browser data", () => {
    const values = new Map<string, string>([
      [getAccountToolsStorageKey("user-a"), "tools-a"],
      [getAccountToolsStorageKey("user-b"), "tools-b"],
      [accountSymbolicFavoritesKey("user-a"), '["symbolic-a"]'],
      [accountSymbolicFavoritesKey("user-b"), '["symbolic-b"]'],
      [GUEST_FAVORITES_KEY, '["guest"]'],
    ]);
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });

    clearAccountLocalData("user-a");

    expect(values.has(getAccountToolsStorageKey("user-a"))).toBe(false);
    expect(values.has(accountSymbolicFavoritesKey("user-a"))).toBe(false);
    expect(values.has(getAccountToolsStorageKey("user-b"))).toBe(true);
    expect(values.has(accountSymbolicFavoritesKey("user-b"))).toBe(true);
    expect(values.has(GUEST_FAVORITES_KEY)).toBe(true);
  });

  it("does not fail after deletion when browser storage is restricted", () => {
    vi.stubGlobal("window", {
      get localStorage() {
        throw new DOMException("Storage is restricted", "SecurityError");
      },
    });

    expect(() => clearAccountLocalData("user-a")).not.toThrow();
  });
});
