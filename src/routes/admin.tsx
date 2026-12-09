/**
 * LAYOUT PROTEGIDO DE `/admin/*` — CENTRAL INTELIGENTE DE OPERAÇÕES
 * ---------------------------------------------------------------------------
 * Fronteira de autorização no servidor + carregamento do workspace operacional.
 */

import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { AdminOutletContext } from "@/components/admin/admin-context";
import { AdminLoginView } from "@/components/admin/admin-login-view";
import { AdminAccessGate } from "@/components/admin/admin-shell";
import {
  useAdminInvalidator,
  useAdminSignOut,
  useAdminWorkspace,
  useSwitchLocalPersona,
} from "@/hooks/use-admin-operations";
import { useAdminTheme } from "@/hooks/use-admin-theme";
import { getAdminContext } from "@/services/admin-service";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Central de Operações | pescaoferta.com" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  beforeLoad: async () => {
    const operator = await getAdminContext();
    if (!operator.authenticated) {
      throw redirect({ to: "/admin/login" });
    }
    return { adminOperator: operator };
  },
  component: AdminLayoutRoute,
});

function AdminLayoutRoute() {
  const { adminOperator: initialOperator } = Route.useRouteContext();
  const { theme } = useAdminTheme();
  const { ctx, workspace } = useAdminWorkspace(initialOperator);
  const invalidate = useAdminInvalidator();
  const switchPersona = useSwitchLocalPersona();
  const signOut = useAdminSignOut();

  const operator = ctx.data ?? initialOperator;

  const handleSwitchPersona = (persona: "owner" | "editor" | "consumer" | "anonymous") => {
    switchPersona.mutate(persona);
  };

  if (!operator.authenticated) {
    return (
      <AdminLoginView
        loginState={{
          configured: operator.mode === "supabase",
          localSandbox: operator.mode === "local-sandbox",
          authenticated: false,
          authorized: false,
          email: null,
        }}
      />
    );
  }

  if (!operator.authorized) {
    return (
      <AdminAccessGate
        operator={operator}
        onSwitchLocalPersona={operator.mode === "local-sandbox" ? handleSwitchPersona : undefined}
      />
    );
  }

  if (workspace.isPending) {
    return (
      <div
        data-admin-theme={theme}
        className="theme-solaris admin-pro flex min-h-dvh items-center justify-center bg-background p-6"
      >
        <div
          role="status"
          aria-busy="true"
          className="w-full max-w-md rounded-xl border border-border bg-card p-6"
        >
          <p className="text-sm font-semibold text-foreground">Carregando Central de Operações…</p>
          <div className="mt-4 space-y-2.5">
            <div className="h-3.5 w-2/3 animate-pulse rounded-md bg-secondary" />
            <div className="h-9 w-full animate-pulse rounded-lg bg-secondary" />
            <div className="h-9 w-full animate-pulse rounded-lg bg-secondary" />
          </div>
        </div>
      </div>
    );
  }

  if (!workspace.data || workspace.data.kind !== "ok") {
    const message = workspace.data
      ? workspace.data.message
      : workspace.error instanceof Error
        ? workspace.error.message
        : "Não foi possível carregar o workspace operacional.";
    return (
      <div
        data-admin-theme={theme}
        className="theme-solaris admin-pro flex min-h-dvh items-center justify-center bg-background p-6"
      >
        <div
          role="alert"
          className="w-full max-w-md rounded-xl border border-destructive/30 bg-card p-6 shadow-sm"
        >
          <h1 className="text-lg font-semibold text-foreground">Falha ao abrir o painel</h1>
          <p className="mt-2 text-sm text-destructive">{message}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void workspace.refetch()}
              className="inline-flex min-h-9 items-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground"
            >
              Tentar novamente
            </button>
            <button
              type="button"
              disabled={signOut.isPending}
              aria-busy={signOut.isPending}
              onClick={() => signOut.mutate()}
              className="inline-flex min-h-9 items-center rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground hover:bg-secondary/70 disabled:opacity-60"
            >
              {signOut.isPending ? "Saindo…" : "Sair do painel"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminOutletContext.Provider
      value={{
        snapshot: workspace.data.data,
        refresh: invalidate,
        onSwitchLocalPersona: handleSwitchPersona,
        switchingPersona: switchPersona.isPending,
      }}
    >
      {workspace.error ? (
        <div
          role="alert"
          className="theme-solaris border-b border-destructive/30 bg-card p-3 text-sm text-foreground"
        >
          Não foi possível atualizar o painel. Os dados anteriores e suas edições foram preservados.
          <button
            type="button"
            disabled={workspace.isFetching}
            onClick={() => void workspace.refetch()}
            className="ml-3 font-semibold underline"
          >
            Recarregar dados do painel
          </button>
        </div>
      ) : null}
      <Outlet />
    </AdminOutletContext.Provider>
  );
}
