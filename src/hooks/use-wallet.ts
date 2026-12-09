import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

import { CREDIT_QUEST_REWARDS } from "@/config/business-rules";
import { INSTAGRAM_URL, WHATSAPP_GROUP_URL } from "@/config/site";
import {
  buildWallet,
  planBulkRedemption,
  planRedemption,
  questEntry,
  type QuestId,
} from "@/domain/credits/wallet";
import { useAccount } from "@/hooks/use-account";
import { addWalletEntries, getWalletEntries } from "@/services/account-service";

const QUESTS = [
  { id: "signup", reward: CREDIT_QUEST_REWARDS.signup, available: true, href: undefined },
  { id: "email", reward: CREDIT_QUEST_REWARDS.email, available: true, href: undefined },
  {
    id: "whatsapp",
    reward: CREDIT_QUEST_REWARDS.whatsapp,
    available: Boolean(WHATSAPP_GROUP_URL),
    href: WHATSAPP_GROUP_URL,
  },
  {
    id: "instagram",
    reward: CREDIT_QUEST_REWARDS.instagram,
    available: Boolean(INSTAGRAM_URL),
    href: INSTAGRAM_URL,
  },
] as const;

/** Saldo, conquistas e resgates da conta aberta neste navegador. */
export function useWallet() {
  const account = useAccount();
  const userId = account.data?.user?.id;
  const queryClient = useQueryClient();
  const walletKey = useMemo(() => ["account-private", userId, "wallet"] as const, [userId]);
  const ledger = useQuery({
    queryKey: walletKey,
    queryFn: () => getWalletEntries(),
    enabled: Boolean(userId),
    refetchOnWindowFocus: "always",
  });
  const entries = useMemo(() => ledger.data?.entries ?? [], [ledger.data]);
  const save = useMutation({
    mutationFn: (next: string[]) => addWalletEntries({ data: { entries: next } }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: walletKey }),
  });
  // Atualização otimista; o servidor é a autoridade e a leitura seguinte corrige divergências.
  const append = useCallback(
    (next: string[]) => {
      queryClient.setQueryData(walletKey, { entries: [...entries, ...next] });
      save.mutate(next);
    },
    [queryClient, walletKey, entries, save],
  );
  const signedIn = Boolean(userId);
  const activation = account.data?.user?.activation;
  const wallet = useMemo(
    () =>
      buildWallet({
        quests: QUESTS.map((quest) =>
          quest.id === "email" &&
          activation &&
          !activation.rewardEarned &&
          (activation.overdue || !activation.pending)
            ? { ...quest, available: false }
            : quest,
        ),
        signedIn,
        entries,
        activationReward: activation?.rewardEarned ?? true,
      }),
    [signedIn, entries, activation],
  );

  const claimQuest = useCallback(
    (id: QuestId) => {
      const entry = questEntry(id);
      if (userId && !entries.includes(entry)) append([entry]);
    },
    [userId, entries, append],
  );

  const preview = useCallback(
    (itemKey: string, cost: number) =>
      planRedemption({ entries, balance: wallet.balance, itemKey, cost }),
    [entries, wallet.balance],
  );

  const redeem = useCallback(
    (itemKey: string, cost: number) => {
      const plan = planRedemption({ entries, balance: wallet.balance, itemKey, cost });
      if (userId && plan.status === "ok") append([plan.entry]);
      return plan;
    },
    [userId, entries, wallet.balance, append],
  );

  const previewAll = useCallback(
    (items: readonly { itemKey: string; cost: number }[]) =>
      planBulkRedemption({ entries, balance: wallet.balance, items }),
    [entries, wallet.balance],
  );

  const redeemAll = useCallback(
    (items: readonly { itemKey: string; cost: number }[]) => {
      const plan = planBulkRedemption({ entries, balance: wallet.balance, items });
      if (userId && plan.status === "ok" && plan.entries.length) append(plan.entries);
      return plan;
    },
    [userId, entries, wallet.balance, append],
  );

  const redemptions = useMemo(
    () =>
      entries.flatMap((entry) => {
        if (!signedIn || !entry.startsWith("redeem:")) return [];
        const parts = entry.split(":");
        return [{ itemKey: parts.slice(1, -1).join(":"), cost: Number(parts.at(-1)) }];
      }),
    [signedIn, entries],
  );

  return {
    ...wallet,
    redemptions,
    signedIn,
    isPending: account.isPending || (signedIn && ledger.isPending),
    claimQuest,
    preview,
    redeem,
    previewAll,
    redeemAll,
  };
}
