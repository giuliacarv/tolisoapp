/**
 * CONTEXTO COMPARTILHADO DAS ROTAS FILHAS DE `/admin`
 */

import { createContext, useContext } from "react";
import type { AdminWorkspaceSnapshot } from "@/services/admin-operations.server";
import type { LocalSandboxPersona } from "@/services/admin-auth.server";

export interface AdminOutletContextValue {
  readonly snapshot: AdminWorkspaceSnapshot;
  readonly refresh: (includePublicCatalog?: boolean) => Promise<void>;
  readonly onSwitchLocalPersona: (persona: LocalSandboxPersona) => void;
  readonly switchingPersona: boolean;
}

export const AdminOutletContext = createContext<AdminOutletContextValue | null>(null);

export function useAdminOutlet(): AdminOutletContextValue {
  const ctx = useContext(AdminOutletContext);
  if (!ctx) {
    throw new Error("useAdminOutlet deve ser usado dentro do layout /admin.");
  }
  return ctx;
}
