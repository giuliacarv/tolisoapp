/**
 * HOOKS DE ORQUESTRAÇÃO — CENTRAL INTELIGENTE DE OPERAÇÕES (TanStack Query)
 * ---------------------------------------------------------------------------
 * Gerencia queries administrativas privadas com invalidação automática das
 * queries públicas do catálogo após publicações, pausas ou arquivamentos.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  getAdminContext,
  getAdminWorkspace,
  signOutAdmin,
  switchLocalAdminPersona,
} from "@/services/admin-service";
import type { AdminOperatorContext } from "@/domain/admin/types";
import type { LocalSandboxPersona } from "@/services/admin-auth.server";
import { accountKeys } from "@/hooks/use-account";
import { queryKeys } from "@/services/queries";

export const adminKeys = {
  all: ["admin-ops"] as const,
  context: ["admin-ops", "context"] as const,
  workspace: ["admin-ops", "workspace"] as const,
};

export function useAdminContext(initialOperator?: AdminOperatorContext) {
  return useQuery({
    queryKey: adminKeys.context,
    queryFn: () => getAdminContext(),
    initialData: initialOperator,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}

export function useAdminWorkspace(initialOperator?: AdminOperatorContext) {
  const ctx = useAdminContext(initialOperator);
  const workspace = useQuery({
    queryKey: adminKeys.workspace,
    queryFn: async () => {
      const result = await getAdminWorkspace();
      // A transient backend failure must retain the last confirmed snapshot.
      // Authorization failures remain explicit results and close the workspace.
      if (result.kind === "unavailable") throw new Error(result.message);
      return result;
    },
    enabled: Boolean(ctx.data?.authorized),
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });

  return { ctx, workspace };
}

export function useAdminInvalidator() {
  const queryClient = useQueryClient();
  return async (includePublicCatalog = false) => {
    await queryClient.invalidateQueries({ queryKey: adminKeys.all }, { throwOnError: true });
    if (includePublicCatalog) {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.products }),
        queryClient.invalidateQueries({ queryKey: queryKeys.coupons }),
        queryClient.invalidateQueries({ queryKey: queryKeys.stores }),
        queryClient.invalidateQueries({ queryKey: queryKeys.categories }),
        queryClient.invalidateQueries({ queryKey: queryKeys.blog }),
      ]);
    }
  };
}

export function useSwitchLocalPersona() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (persona: LocalSandboxPersona) => switchLocalAdminPersona({ data: { persona } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminKeys.all });
    },
  });
}

export function useAdminSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => signOutAdmin(),
    onSuccess: async () => {
      await queryClient.cancelQueries({ queryKey: adminKeys.all });
      await queryClient.cancelQueries({ queryKey: accountKeys.private });
      queryClient.removeQueries({ queryKey: adminKeys.all });
      queryClient.removeQueries({ queryKey: accountKeys.private });
      queryClient.removeQueries({ queryKey: accountKeys.session });
      window.location.assign("/admin/login");
    },
  });
}
