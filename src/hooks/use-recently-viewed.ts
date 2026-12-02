import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { accountKeys, useAccount, useSavedItems } from "@/hooks/use-account";
import { clearSavedItems, recordRecentView } from "@/services/account-service";

const EMPTY_IDS: string[] = [];

import { useLocalIdList } from "@/hooks/use-local-id-list";
import {
  GUEST_RECENTLY_VIEWED_KEY,
  RECENTLY_VIEWED_LIMIT,
  readStringList,
  writeStringList,
} from "@/lib/local-preferences";

/** Histórico local de produtos visualizados (máximo de 12 itens, sem dados pessoais). */
export function useRecentlyViewed() {
  const { ids, clear } = useLocalIdList(GUEST_RECENTLY_VIEWED_KEY);

  const { account, saved, userId } = useSavedItems();
  const queryClient = useQueryClient();
  const [isClearing, setIsClearing] = useState(false);
  const clearRecentlyViewed = async () => {
    if (isClearing || account.isPending || account.isError) return;
    if (!userId) {
      clear();
      return;
    }
    setIsClearing(true);
    try {
      await clearSavedItems({ data: { kind: "recent" } });
      await queryClient.invalidateQueries({ queryKey: accountKeys.saved(userId) });
      toast.success("Histórico da conta apagado.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível limpar o histórico.");
    } finally {
      setIsClearing(false);
    }
  };
  return {
    recentIds:
      account.isPending || account.isError
        ? EMPTY_IDS
        : userId
          ? (saved.data?.recent ?? EMPTY_IDS)
          : ids,
    clearRecentlyViewed,
    isClearing,
    limit: RECENTLY_VIEWED_LIMIT,
    isAccount: Boolean(userId),
  };
}

/**
 * Registra a visualização de um produto assim que a página é montada.
 * Lê direto do storage para não depender do snapshot em memória (evita
 * sobrescrever registros feitos em outra aba).
 */
export function useRegisterRecentlyViewed(productId: string | undefined) {
  const account = useAccount();
  const userId = account.data?.user?.id;
  const queryClient = useQueryClient();
  const lastRecord = useRef("");
  const register = useCallback(
    (id: string) => {
      if (userId) {
        const sync = async () => {
          try {
            await recordRecentView({ data: { productId: id } });
            await queryClient.invalidateQueries({ queryKey: accountKeys.saved(userId) });
          } catch {
            toast.error("Não foi possível sincronizar esta visualização.", {
              action: { label: "Tentar novamente", onClick: () => void sync() },
            });
          }
        };
        void sync();
        return;
      }
      const current = readStringList(GUEST_RECENTLY_VIEWED_KEY).filter((item) => item !== id);
      writeStringList(GUEST_RECENTLY_VIEWED_KEY, [id, ...current].slice(0, RECENTLY_VIEWED_LIMIT));
    },
    [userId, queryClient],
  );

  useEffect(() => {
    if (!productId) {
      lastRecord.current = "";
      return;
    }
    if (account.isPending || account.isError) return;
    const recordKey = `${userId ?? "guest"}:${productId}`;
    if (lastRecord.current === recordKey) return;
    lastRecord.current = recordKey;
    register(productId);
  }, [productId, register, account.isPending, account.isError, userId]);
}
