import { useCallback, useMemo } from "react";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { mergeFavoriteIds, shouldStoreFavoriteLocally } from "@/domain/favorites";
import { useLocalIdList } from "@/hooks/use-local-id-list";
import { accountKeys, useSavedItems } from "@/hooks/use-account";
import { accountErrorMessage } from "@/lib/account-feedback";
import { accountSymbolicFavoritesKey, GUEST_FAVORITES_KEY } from "@/lib/local-preferences";
import { clearSavedItems, setFavorite } from "@/services/account-service";

const EMPTY_IDS: string[] = [];

/**
 * Visitor favorites stay local. Authenticated users store real products in their account and
 * symbolic fallback products in account-scoped local preferences.
 */
export function useFavorites() {
  const { account, saved, userId } = useSavedItems();
  const guestLocal = useLocalIdList(GUEST_FAVORITES_KEY);
  const accountLocal = useLocalIdList(accountSymbolicFavoritesKey(userId ?? "signed-out"));
  const local = userId ? accountLocal : guestLocal;
  const { ids: localIds, idSet: localIdSet, set: setLocalIds, clear: clearLocalIds } = local;
  const queryClient = useQueryClient();
  const accountIds = userId ? (saved.data?.favorites ?? EMPTY_IDS) : EMPTY_IDS;
  const ids = useMemo(() => {
    if (account.isPending || account.isError) return EMPTY_IDS;
    return userId ? mergeFavoriteIds(accountIds, localIds) : localIds;
  }, [account.isPending, account.isError, userId, accountIds, localIds]);
  const accountIdSet = useMemo(() => new Set(accountIds), [accountIds]);
  const idSet = useMemo(() => new Set(ids), [ids]);
  const mutation = useMutation({
    mutationFn: (action: { productId: string; saved: boolean } | { clear: true }) =>
      "clear" in action
        ? clearSavedItems({ data: { kind: "favorites" } })
        : setFavorite({ data: action }),
    onSuccess: async (_result, action) => {
      if ("clear" in action) clearLocalIds();
      if (userId) await queryClient.invalidateQueries({ queryKey: accountKeys.saved(userId) });
    },
    onError: (error) =>
      toast.error(accountErrorMessage(error, "Não foi possível atualizar seus favoritos.")),
  });
  const loadError = account.error ?? saved.error;
  const clear = () => {
    if (loadError) {
      toast.error(
        accountErrorMessage(
          loadError,
          "Não foi possível carregar seus favoritos. Tente novamente.",
        ),
      );
      return;
    }
    if (account.isPending || mutation.isPending || (userId && (!saved.data || saved.isPending)))
      return;
    if (userId && accountIds.length > 0) mutation.mutate({ clear: true });
    else clearLocalIds();
  };

  const isFavorite = useCallback((productId: string) => idSet.has(productId), [idSet]);

  const toggleFavorite = useCallback(
    (productId: string, symbolicFallback = false): boolean => {
      const alreadySaved = idSet.has(productId);
      if (account.isError || loadError) {
        toast.error(
          accountErrorMessage(
            loadError,
            "Não foi possível carregar seus favoritos. Tente novamente.",
          ),
        );
        return alreadySaved;
      }
      if (account.isPending || mutation.isPending || (userId && (!saved.data || saved.isPending))) {
        return alreadySaved;
      }

      if (alreadySaved) {
        if (localIdSet.has(productId)) {
          setLocalIds(localIds.filter((id) => id !== productId));
        }
        if (userId && accountIdSet.has(productId)) mutation.mutate({ productId, saved: false });
      } else if (shouldStoreFavoriteLocally({ authenticated: Boolean(userId), symbolicFallback })) {
        // Fallback IDs have no row in `products`, so the account FK cannot store them.
        setLocalIds([productId, ...localIds]);
      } else if (userId) {
        mutation.mutate({ productId, saved: true });
      }
      return !alreadySaved;
    },
    [
      accountIdSet,
      account.isPending,
      account.isError,
      idSet,
      loadError,
      localIdSet,
      localIds,
      mutation,
      saved.data,
      saved.isPending,
      setLocalIds,
      userId,
    ],
  );

  const removeFavorite = useCallback(
    (productId: string) => {
      if (account.isError || loadError) {
        toast.error(
          accountErrorMessage(
            loadError,
            "Não foi possível carregar seus favoritos. Tente novamente.",
          ),
        );
        return;
      }
      if (account.isPending || mutation.isPending || (userId && (!saved.data || saved.isPending))) {
        return;
      }
      if (localIdSet.has(productId)) setLocalIds(localIds.filter((id) => id !== productId));
      if (userId && accountIdSet.has(productId)) mutation.mutate({ productId, saved: false });
    },
    [
      accountIdSet,
      account.isPending,
      account.isError,
      loadError,
      localIdSet,
      localIds,
      mutation,
      saved.data,
      saved.isPending,
      setLocalIds,
      userId,
    ],
  );

  const refetch = useCallback(() => {
    void account.refetch();
    if (userId) void saved.refetch();
  }, [account, saved, userId]);

  return {
    favoriteIds: ids,
    count: ids.length,
    isFavorite,
    toggleFavorite,
    removeFavorite,
    clearFavorites: clear,
    refetch,
    isPending: account.isPending || mutation.isPending || Boolean(userId && saved.isPending),
    isFetching: account.isFetching || Boolean(userId && saved.isFetching),
    error: account.error ?? saved.error,
    isAccount: Boolean(userId),
  };
}
