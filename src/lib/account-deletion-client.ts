import { accountSymbolicFavoritesKey, accountWalletKey } from "@/lib/local-preferences";
import { clearAccountToolsState } from "@/lib/account-local-tools";

/** Clear only data keyed to the account being removed on this browser. */
export function clearAccountLocalData(userId: string): void {
  if (!userId || typeof window === "undefined") return;

  try {
    clearAccountToolsState(userId);
    window.localStorage.removeItem(accountSymbolicFavoritesKey(userId));
    window.localStorage.removeItem(accountWalletKey(userId));
  } catch {
    // Browser storage may be unavailable or restricted.
  }
}
