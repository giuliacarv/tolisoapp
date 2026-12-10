/**
 * Transição de marca (Tô Liso / EconomizAI → PescaOferta): copia, uma vez por
 * carregamento, os dados que o navegador guardou com chaves antigas para as
 * chaves novas e apaga as antigas. Idempotente: chave nova existente nunca é
 * sobrescrita. Pode ser removido quando os visitantes antigos já tiverem migrado.
 */

const LEGACY_KEYS: ReadonlyArray<readonly [legacy: string, current: string]> = [
  ["economizai_cookie_consent", "pescaoferta_cookie_consent"],
  ["economizai_guest_favorites", "pescaoferta_guest_favorites"],
  ["economizai_guest_recently_viewed", "pescaoferta_guest_recently_viewed"],
  ["toliso-admin-theme", "pescaoferta-admin-theme"],
];

const LEGACY_PREFIXES: ReadonlyArray<readonly [legacy: string, current: string]> = [
  ["toliso_user_tools_v1:", "pescaoferta_user_tools_v1:"],
  ["toliso_wallet_", "pescaoferta_wallet_"],
  ["toliso:admin:blog:autosave:", "pescaoferta:admin:blog:autosave:"],
];

let migrated = false;

function moveKey(storage: Storage, legacy: string, current: string) {
  const legacyValue = storage.getItem(legacy);
  if (legacyValue === null) return;
  if (storage.getItem(current) === null) storage.setItem(current, legacyValue);
  storage.removeItem(legacy);
}

export function migrateLegacyStorageKeys(): void {
  if (migrated || typeof window === "undefined") return;
  migrated = true;
  try {
    const storage = window.localStorage;
    for (const [legacy, current] of LEGACY_KEYS) moveKey(storage, legacy, current);
    const keys: string[] = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key) keys.push(key);
    }
    for (const key of keys) {
      for (const [legacy, current] of LEGACY_PREFIXES) {
        if (key.startsWith(legacy)) moveKey(storage, key, current + key.slice(legacy.length));
      }
    }
  } catch {
    // Armazenamento indisponível (modo privado, cota): segue sem migrar.
  }
}

/** Só para testes: permite rodar a migração de novo no mesmo processo. */
export function resetLegacyStorageMigrationForTests(): void {
  migrated = false;
}
