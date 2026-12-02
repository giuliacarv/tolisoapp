import { useCallback, useMemo } from "react";

import { useLocalIdList } from "@/hooks/use-local-id-list";
import { GUEST_FAVORITES_KEY } from "@/lib/local-preferences";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { accountKeys, useSavedItems } from "@/hooks/use-account";
import { setFavorite, clearSavedItems } from "@/services/account-service";
import { accountErrorMessage } from "@/lib/account-feedback";

const EMPTY_IDS: string[] = [];

/**
 * Visitors use local preferences; authenticated users use the private database.
 */
export function useFavorites() {
  const local = useLocalIdList(GUEST_FAVORITES_KEY);
  const { account, saved, userId } = useSavedItems();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (action: { productId: string; saved: boolean } | { clear: true }) =>
      "clear" in action
        ? clearSavedItems({ data: { kind: "favorites" } })
        : setFavorite({ data: action }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: accountKeys.saved(userId) }),
    onError: (error) =>
      toast.error(accountErrorMessage(error, "Não foi possível atualizar seus favoritos.")),
  });
  const ids =
    account.isPending || account.isError
      ? EMPTY_IDS
      : userId
        ? (saved.data?.favorites ?? EMPTY_IDS)
        : local.ids;
  const idSet = useMemo(() => new Set(ids), [ids]);
  const set = local.set;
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
    if (userId) mutation.mutate({ clear: true });
    else if (!account.isPending && !account.isError) local.clear();
  };

  const isFavorite = useCallback((productId: string) => idSet.has(productId), [idSet]);

  const toggleFavorite = useCallback(
    (productId: string): boolean => {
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
      if (account.isPending || mutation.isPending || (userId && !saved.data)) return alreadySaved;
      if (userId) {
        mutation.mutate({ productId, saved: !alreadySaved });
        return !alreadySaved;
      }
      // Novos favoritos entram no topo para refletir a ordem de interesse.
      set(alreadySaved ? ids.filter((id) => id !== productId) : [productId, ...ids]);
      return !alreadySaved;
    },
    [ids, idSet, set, account.isPending, account.isError, loadError, mutation, userId, saved.data],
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
      if (userId) mutation.mutate({ productId, saved: false });
      else if (!account.isPending && !account.isError) set(ids.filter((id) => id !== productId));
    },
    [ids, set, userId, mutation, account.isPending, account.isError, loadError],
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
