/**
 * PREFERÊNCIAS LOCAIS DO NAVEGADOR
 * ---------------------------------------------------------------------------
 * Camada mínima sobre o `localStorage` para guardar apenas preferências de
 * navegação (favoritos e histórico de visualização).
 *
 * REGRA DE SEGURANÇA: aqui NUNCA devem ser gravados senhas, códigos de cupom,
 * tokens de sessão ou dados de pagamento. A exceção decidida em 08/12/2026 é a
 * carteira de créditos (conquistas e resgates por ID, sem valor financeiro).
 *
 * Produtos reais de contas autenticadas usam o Supabase. IDs do fallback
 * simbólico ficam locais, em uma chave isolada por conta, porque não existem na
 * tabela `products`. A importação de favoritos de visitantes continua explícita.
 */

import { migrateLegacyStorageKeys } from "@/lib/legacy-storage-migration";

/** Chave histórica estável para favoritos mantidos por visitantes neste navegador. */
export const GUEST_FAVORITES_KEY = "pescaoferta_guest_favorites";
/** IDs simbólicos de contas autenticadas ficam locais e isolados por titular. */
export function accountSymbolicFavoritesKey(userId: string): string {
  return `economizai_account_symbolic_favorites_${userId}`;
}
/** Carteira de créditos isolada por titular. */
export function accountWalletKey(userId: string): string {
  return `pescaoferta_wallet_${userId}`;
}
export const GUEST_RECENTLY_VIEWED_KEY = "pescaoferta_guest_recently_viewed";

/** Limite do histórico "Vistos recentemente". */
export const RECENTLY_VIEWED_LIMIT = 12;

type Listener = () => void;

const listeners = new Map<string, Set<Listener>>();

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

/** Lê uma lista de IDs (strings) validando o formato do JSON persistido. */
export function readStringList(key: string): string[] {
  if (!isBrowser()) return [];

  try {
    migrateLegacyStorageKeys();
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((item): item is string => typeof item === "string" && item.length > 0);
  } catch {
    // Conteúdo corrompido ou storage indisponível: trata como lista vazia.
    return [];
  }
}

/** Grava a lista e notifica os assinantes (inclusive em outras abas via evento nativo). */
export function writeStringList(key: string, value: string[]): void {
  if (!isBrowser()) return;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Modo privado / cota excedida: o recurso é opcional, seguimos sem persistir.
  }

  emit(key);
}

/** Lê um valor textual simples (preferências de interface, sem dados pessoais). */
export function readString(key: string): string | null {
  if (!isBrowser()) return null;

  try {
    migrateLegacyStorageKeys();
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Grava um valor textual simples e notifica os assinantes. */
export function writeString(key: string, value: string): void {
  if (!isBrowser()) return;

  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Modo privado / cota excedida: a preferência vale apenas nesta sessão.
  }

  emit(key);
}

export function subscribeToKey(key: string, listener: Listener): () => void {
  const set = listeners.get(key) ?? new Set<Listener>();
  set.add(listener);
  listeners.set(key, set);

  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === key) listener();
  };

  if (isBrowser()) window.addEventListener("storage", onStorage);

  return () => {
    set.delete(listener);
    if (isBrowser()) window.removeEventListener("storage", onStorage);
  };
}

function emit(key: string): void {
  listeners.get(key)?.forEach((listener) => listener());
}
