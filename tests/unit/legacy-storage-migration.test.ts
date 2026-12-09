import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  migrateLegacyStorageKeys,
  resetLegacyStorageMigrationForTests,
} from "@/lib/legacy-storage-migration";

class MemoryStorage implements Storage {
  private readonly map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.has(key) ? (this.map.get(key) as string) : null;
  }
  key(index: number) {
    return [...this.map.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
}

describe("migração das chaves antigas do navegador (Tô Liso / EconomizAI → PescaOferta)", () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    vi.stubGlobal("window", { localStorage: storage });
    resetLegacyStorageMigrationForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetLegacyStorageMigrationForTests();
  });

  it("move chaves exatas e por prefixo e apaga as antigas", () => {
    storage.setItem("economizai_cookie_consent", '{"analytics":false}');
    storage.setItem("economizai_guest_favorites", '["a"]');
    storage.setItem("toliso_user_tools_v1:user-1", '{"alerts":[]}');
    storage.setItem("toliso_wallet_user-1", '{"balance":3}');
    storage.setItem("toliso:admin:blog:autosave:new", '{"title":"x"}');

    migrateLegacyStorageKeys();

    expect(storage.getItem("pescaoferta_cookie_consent")).toBe('{"analytics":false}');
    expect(storage.getItem("pescaoferta_guest_favorites")).toBe('["a"]');
    expect(storage.getItem("pescaoferta_user_tools_v1:user-1")).toBe('{"alerts":[]}');
    expect(storage.getItem("pescaoferta_wallet_user-1")).toBe('{"balance":3}');
    expect(storage.getItem("pescaoferta:admin:blog:autosave:new")).toBe('{"title":"x"}');
    expect(storage.getItem("economizai_cookie_consent")).toBeNull();
    expect(storage.getItem("toliso_wallet_user-1")).toBeNull();
  });

  it("não sobrescreve um valor que já existe na chave nova", () => {
    storage.setItem("economizai_guest_favorites", '["antigo"]');
    storage.setItem("pescaoferta_guest_favorites", '["novo"]');

    migrateLegacyStorageKeys();

    expect(storage.getItem("pescaoferta_guest_favorites")).toBe('["novo"]');
    expect(storage.getItem("economizai_guest_favorites")).toBeNull();
  });

  it("é idempotente e não falha sem window", () => {
    migrateLegacyStorageKeys();
    migrateLegacyStorageKeys();
    vi.unstubAllGlobals();
    resetLegacyStorageMigrationForTests();
    expect(() => migrateLegacyStorageKeys()).not.toThrow();
  });
});
