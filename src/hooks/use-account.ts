import { useQuery } from "@tanstack/react-query";
import { useHydrated } from "@/hooks/use-hydrated";
import { getAccount, getSavedItems } from "@/services/account-service";

export const accountKeys = {
  session: ["account-session"] as const,
  private: ["account-private"] as const,
  saved: (userId: string | undefined) => ["account-private", userId, "saved"] as const,
  profile: (userId: string | undefined) => ["account-private", userId, "profile"] as const,
};

export function useAccount() {
  const hydrated = useHydrated();
  const query = useQuery({
    queryKey: accountKeys.session,
    queryFn: () => getAccount(),
    staleTime: 30_000,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    retry: false,
    enabled: hydrated,
  });
  // Streaming routes may hydrate after this shared query already resolved.
  // Each component's first client render must still match its server snapshot.
  return {
    ...query,
    data: hydrated ? query.data : undefined,
    isPending: !hydrated || query.isPending,
    isError: hydrated && query.isError,
    error: hydrated ? query.error : null,
  };
}

export function useSavedItems() {
  const account = useAccount();
  const userId = account.data?.user?.id;
  const saved = useQuery({
    queryKey: accountKeys.saved(userId),
    queryFn: () => getSavedItems(),
    enabled: Boolean(userId),
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
  return { account, saved, userId };
}
