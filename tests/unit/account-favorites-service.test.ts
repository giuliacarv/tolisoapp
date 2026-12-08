import { beforeEach, describe, expect, it, vi } from "vitest";

const clients = vi.hoisted(() => ({
  require: vi.fn(),
  checkAccountError: vi.fn(),
}));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validator: { parse: (value: unknown) => unknown } | undefined;
    const builder = {
      validator: (schema: typeof validator) => {
        validator = schema;
        return builder;
      },
      handler:
        (handler: (context: { data: unknown }) => Promise<unknown>) =>
        async (options: { data?: unknown } = {}) =>
          handler({ data: validator ? validator.parse(options.data) : options.data }),
    };
    return builder;
  },
}));

vi.mock("../../src/services/account.server", () => ({
  accountClient: vi.fn(),
  accountAdminClient: vi.fn(),
  temporaryAccountClient: vi.fn(),
  accountConfiguration: vi.fn(),
  accountCallback: vi.fn(),
  googleAccountCallback: vi.fn(),
  setGoogleOAuthTermsAcceptance: vi.fn(),
  requireAccount: clients.require,
  checkAccountError: clients.checkAccountError,
}));

import { clearSavedItems, getSavedItems, setFavorite } from "../../src/services/account-service";

interface FavoriteQueryResult {
  data: Array<{ product_id?: string }> | null;
  error: null;
}

class FavoriteQuery implements PromiseLike<FavoriteQueryResult> {
  constructor(private readonly result: FavoriteQueryResult = { data: [], error: null }) {}

  select = vi.fn(() => this);
  eq = vi.fn(() => this);
  order = vi.fn(() => this);
  limit = vi.fn(() => this);
  delete = vi.fn(() => this);
  upsert = vi.fn(async () => ({ error: null }));

  then<TResult1 = FavoriteQueryResult, TResult2 = never>(
    onfulfilled?: ((value: FavoriteQueryResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(this.result).then(onfulfilled, onrejected);
  }
}

describe("account favorites service", () => {
  beforeEach(() => vi.resetAllMocks());

  it("writes each real favorite under the authenticated owner", async () => {
    const favoriteA = new FavoriteQuery();
    const favoriteB = new FavoriteQuery();
    const fromA = vi.fn(() => favoriteA);
    const fromB = vi.fn(() => favoriteB);
    clients.require
      .mockResolvedValueOnce({ client: { from: fromA }, user: { id: "user-a" } })
      .mockResolvedValueOnce({ client: { from: fromB }, user: { id: "user-b" } });

    await setFavorite({ data: { productId: "product-1", saved: true } });
    await setFavorite({ data: { productId: "product-1", saved: true } });

    expect(fromA).toHaveBeenCalledWith("user_favorites");
    expect(fromB).toHaveBeenCalledWith("user_favorites");
    expect(favoriteA.upsert).toHaveBeenCalledWith(
      { user_id: "user-a", product_id: "product-1" },
      { onConflict: "user_id,product_id", ignoreDuplicates: true },
    );
    expect(favoriteB.upsert).toHaveBeenCalledWith(
      { user_id: "user-b", product_id: "product-1" },
      { onConflict: "user_id,product_id", ignoreDuplicates: true },
    );
  });

  it("loads and removes only rows owned by the authenticated user", async () => {
    const favorites = new FavoriteQuery({ data: [{ product_id: "product-1" }], error: null });
    const recent = new FavoriteQuery({ data: [{ product_id: "product-2" }], error: null });
    const from = vi.fn((table: string) => (table === "user_favorites" ? favorites : recent));
    clients.require.mockResolvedValue({ client: { from }, user: { id: "user-a" } });

    await expect(getSavedItems()).resolves.toEqual({
      favorites: ["product-1"],
      recent: ["product-2"],
    });
    expect(favorites.eq).toHaveBeenCalledWith("user_id", "user-a");

    await setFavorite({ data: { productId: "product-1", saved: false } });
    expect(favorites.delete).toHaveBeenCalledOnce();
    expect(favorites.eq).toHaveBeenNthCalledWith(2, "user_id", "user-a");
    expect(favorites.eq).toHaveBeenNthCalledWith(3, "product_id", "product-1");
  });

  it("clears only the authenticated user's favorites", async () => {
    const favorites = new FavoriteQuery();
    const from = vi.fn(() => favorites);
    clients.require.mockResolvedValue({ client: { from }, user: { id: "user-a" } });

    await clearSavedItems({ data: { kind: "favorites" } });

    expect(from).toHaveBeenCalledWith("user_favorites");
    expect(favorites.delete).toHaveBeenCalledOnce();
    expect(favorites.eq).toHaveBeenCalledWith("user_id", "user-a");
  });
});
