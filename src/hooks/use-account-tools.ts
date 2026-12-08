import { useCallback, useRef, useSyncExternalStore } from "react";

import {
  EMPTY_ACCOUNT_TOOLS_STATE,
  createCustomListInState,
  deleteCustomListFromState,
  removePriceTargetFromState,
  renameCustomListInState,
  toggleInterestCategoryInState,
  toggleProductInCustomList,
  toggleSavedCouponInState,
  upsertPriceTargetInState,
  type AccountToolsState,
} from "@/domain/account-tools";
import {
  clearAccountToolsState,
  readAccountToolsState,
  subscribeAccountTools,
  writeAccountToolsState,
} from "@/lib/account-local-tools";

function createListId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `list-${crypto.randomUUID()}`;
  }
  return `list-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Orquestra as ferramentas locais por usuário (metas de preço, cupons salvos,
 * listas personalizadas e categorias de interesse) com hidratação segura.
 */
export function useAccountTools(userId: string | undefined) {
  const cache = useRef<{ key: string; raw: string; value: AccountToolsState }>({
    key: "",
    raw: "",
    value: EMPTY_ACCOUNT_TOOLS_STATE,
  });

  const subscribe = useCallback(
    (listener: () => void) => subscribeAccountTools(userId, listener),
    [userId],
  );

  const getSnapshot = useCallback(() => {
    if (!userId) return EMPTY_ACCOUNT_TOOLS_STATE;
    const next = readAccountToolsState(userId);
    const raw = JSON.stringify(next);
    if (cache.current.key !== userId || cache.current.raw !== raw) {
      cache.current = { key: userId, raw, value: next };
    }
    return cache.current.value;
  }, [userId]);

  const state = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_ACCOUNT_TOOLS_STATE);

  const commit = useCallback(
    (updater: (current: AccountToolsState) => AccountToolsState) => {
      if (!userId) return;
      const current = readAccountToolsState(userId);
      writeAccountToolsState(userId, updater(current));
    },
    [userId],
  );

  const upsertPriceTarget = useCallback(
    (productId: string, targetPrice: number) => {
      commit((current) => upsertPriceTargetInState(current, productId, targetPrice));
    },
    [commit],
  );

  const removePriceTarget = useCallback(
    (productId: string) => {
      commit((current) => removePriceTargetFromState(current, productId));
    },
    [commit],
  );

  const clearPriceTargets = useCallback(() => {
    commit((current) => ({ ...current, priceTargets: [] }));
  }, [commit]);

  const toggleSavedCoupon = useCallback(
    (couponId: string): boolean => {
      if (!userId) return false;
      const current = readAccountToolsState(userId);
      const result = toggleSavedCouponInState(current, couponId);
      writeAccountToolsState(userId, result.next);
      return result.saved;
    },
    [userId],
  );

  const clearSavedCoupons = useCallback(() => {
    commit((current) => ({ ...current, savedCouponIds: [] }));
  }, [commit]);

  const createList = useCallback(
    (name: string) => {
      if (!userId) return { ok: false as const, error: "Sessão indisponível." };
      const current = readAccountToolsState(userId);
      const result = createCustomListInState(current, name, createListId());
      if (result.ok) writeAccountToolsState(userId, result.next);
      return result;
    },
    [userId],
  );

  const renameList = useCallback(
    (listId: string, name: string) => {
      if (!userId) return { ok: false as const, error: "Sessão indisponível." };
      const current = readAccountToolsState(userId);
      const result = renameCustomListInState(current, listId, name);
      if (result.ok) writeAccountToolsState(userId, result.next);
      return result;
    },
    [userId],
  );

  const deleteList = useCallback(
    (listId: string) => {
      commit((current) => deleteCustomListFromState(current, listId));
    },
    [commit],
  );

  const toggleProductInList = useCallback(
    (listId: string, productId: string): boolean => {
      if (!userId) return false;
      const current = readAccountToolsState(userId);
      const result = toggleProductInCustomList(current, listId, productId);
      writeAccountToolsState(userId, result.next);
      return result.included;
    },
    [userId],
  );

  const toggleCategoryInterest = useCallback(
    (categoryId: string) => {
      commit((current) => toggleInterestCategoryInState(current, categoryId));
    },
    [commit],
  );

  const clearCategoryInterests = useCallback(() => {
    commit((current) => ({ ...current, interestCategoryIds: [] }));
  }, [commit]);

  const resetAllLocalTools = useCallback(() => {
    if (!userId) return;
    clearAccountToolsState(userId);
  }, [userId]);

  return {
    state,
    upsertPriceTarget,
    removePriceTarget,
    clearPriceTargets,
    toggleSavedCoupon,
    clearSavedCoupons,
    createList,
    renameList,
    deleteList,
    toggleProductInList,
    toggleCategoryInterest,
    clearCategoryInterests,
    resetAllLocalTools,
  };
}
