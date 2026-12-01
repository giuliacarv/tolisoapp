import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { accountKeys, useAccount } from "@/hooks/use-account";

/** Discard private caches when cookies select a different account (including another tab). */
export function AccountCache() {
  const account = useAccount();
  const client = useQueryClient();
  const userId = account.data?.user?.id;
  useEffect(() => {
    if (account.isPending || account.isError) return;
    client.removeQueries({
      queryKey: accountKeys.private,
      predicate: (query) => query.queryKey[1] !== userId,
    });
  }, [client, userId, account.isPending, account.isError]);
  return null;
}
