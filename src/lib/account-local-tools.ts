import {
  EMPTY_ACCOUNT_TOOLS_STATE,
  accountToolsStateSchema,
  type AccountToolsState,
} from "@/domain/account-tools";
import { migrateLegacyStorageKeys } from "@/lib/legacy-storage-migration";

const STORAGE_PREFIX = "pescaoferta_user_tools_v1:";

type Listener = () => void;
const listeners = new Map<string, Set<Listener>>();

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function getAccountToolsStorageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

export function readAccountToolsState(userId: string | undefined): AccountToolsState {
  if (!userId || !isBrowser()) return EMPTY_ACCOUNT_TOOLS_STATE;
  const key = getAccountToolsStorageKey(userId);
  try {
    migrateLegacyStorageKeys();
    const raw = window.localStorage.getItem(key);
    if (!raw) return EMPTY_ACCOUNT_TOOLS_STATE;
    const parsed: unknown = JSON.parse(raw);
    const validated = accountToolsStateSchema.safeParse(parsed);
    return validated.success ? validated.data : EMPTY_ACCOUNT_TOOLS_STATE;
  } catch {
    return EMPTY_ACCOUNT_TOOLS_STATE;
  }
}

export function writeAccountToolsState(userId: string, state: AccountToolsState): void {
  if (!userId || !isBrowser()) return;
  const key = getAccountToolsStorageKey(userId);
  try {
    window.localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // Modo privado / cota excedida: mantém estado em memória sem quebrar a tela.
  }
  emit(key);
}

export function clearAccountToolsState(userId: string): void {
  if (!userId || !isBrowser()) return;
  const key = getAccountToolsStorageKey(userId);
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignora falha de storage em modo restrito.
  }
  emit(key);
}

export function subscribeAccountTools(userId: string | undefined, listener: Listener): () => void {
  if (!userId) return () => {};
  const key = getAccountToolsStorageKey(userId);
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
