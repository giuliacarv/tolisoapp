import * as Dialog from "@radix-ui/react-dialog";
/**
 * SHELL OPERACIONAL — CENTRAL INTELIGENTE DE OPERAÇÕES (TOLISOAPP / ECONOMIZAI)
 * ---------------------------------------------------------------------------
 * Identidade Solaris aplicada a densidade de produto SaaS profissional:
 * sidebar fixa no desktop, gaveta acessível no mobile, cabeçalho contextual
 * e banner transparente de ambiente + controle de perfil local.
 */

import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  ArrowUpRight,
  BookOpenText,
  Box,
  Cpu,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  Tag,
  Ticket,
  X,
} from "lucide-react";

import type { AdminOperatorContext, OperationalMetrics } from "@/domain/admin/types";
import { useAdminSignOut } from "@/hooks/use-admin-operations";
import { useAdminTheme } from "@/hooks/use-admin-theme";
import type { LocalSandboxPersona } from "@/services/admin-auth.server";
import { cn } from "@/lib/utils";

interface AdminShellProps {
  readonly operator: AdminOperatorContext;
  readonly metrics?: OperationalMetrics;
  readonly onSwitchLocalPersona?: (persona: LocalSandboxPersona) => void;
  readonly switchingPersona?: boolean;
  readonly title: string;
  readonly subtitle?: string;
  readonly actions?: ReactNode;
  readonly children: ReactNode;
}

interface NavItem {
  readonly to: string;
  readonly label: string;
  readonly icon: typeof LayoutDashboard;
  readonly exact?: boolean;
  readonly badge?: number;
}

export function AdminShell({
  operator,
  metrics,
  onSwitchLocalPersona,
  switchingPersona,
  title,
  subtitle,
  actions,
  children,
}: AdminShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { theme, toggleTheme } = useAdminTheme();
  const signOut = useAdminSignOut();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const groups: { readonly heading: string; readonly items: readonly NavItem[] }[] = [
    {
      heading: "Workspace",
      items: [
        {
          to: "/admin",
          label: "Visão geral",
          icon: LayoutDashboard,
          exact: true,
          badge:
            metrics && metrics.expiring24hCount + metrics.publishedNeedsAttentionCount > 0
              ? metrics.expiring24hCount + metrics.publishedNeedsAttentionCount
              : undefined,
        },
        {
          to: "/admin/captura",
          label: "Central de captura",
          icon: Inbox,
          badge:
            metrics && metrics.pendingCaptureCount > 0 ? metrics.pendingCaptureCount : undefined,
        },
      ],
    },
    {
      heading: "Catálogo",
      items: [
        {
          to: "/admin/ofertas",
          label: "Ofertas e rascunhos",
          icon: Tag,
          badge:
            metrics && metrics.awaitingReviewCount > 0 ? metrics.awaitingReviewCount : undefined,
        },
        {
          to: "/admin/produtos",
          label: "Produtos base",
          icon: Box,
        },
        {
          to: "/admin/cupons",
          label: "Cupons",
          icon: Ticket,
        },
        {
          to: "/admin/blog",
          label: "Blog",
          icon: BookOpenText,
        },
      ],
    },
    {
      heading: "Operação",
      items: [
        {
          to: "/admin/ia",
          label: "Integrações LLM",
          icon: Cpu,
        },
        {
          to: "/admin/distribuicao",
          label: "Distribuição",
          icon: Send,
        },
        {
          to: "/admin/atividade",
          label: "Auditoria e histórico",
          icon: Activity,
        },
        {
          to: "/admin/configuracoes",
          label: "Configurações",
          icon: Settings,
        },
      ],
    },
  ];

  function isActive(item: NavItem) {
    if (item.exact) return pathname === item.to || pathname === `${item.to}/`;
    return pathname === item.to || pathname.startsWith(`${item.to}/`);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between gap-2 border-b border-border px-4">
        <Link to="/admin" className="group flex items-center gap-2.5 rounded-lg">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-primary shadow-[0_2px_8px_-3px_color-mix(in_oklch,var(--ink)_65%,transparent)] transition-transform group-hover:scale-[1.03]">
            <Sparkles className="size-3.5" strokeWidth={2.4} aria-hidden />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="font-display block truncate text-[0.875rem] font-bold tracking-[-0.045em] text-foreground">
              pescapromo<span className="text-primary">.</span>com
            </span>
            <span className="block text-[0.6875rem] font-medium text-muted-foreground">
              Central de Operações
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Fechar navegação"
          className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground lg:hidden"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>

      <div className="p-3">
        <Link
          to="/admin/captura"
          onClick={() => setMobileNavOpen(false)}
          className="flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-95"
        >
          <Plus className="size-3.5 shrink-0" strokeWidth={2.5} aria-hidden />
          Capturar / Novo cadastro
        </Link>
      </div>

      <nav
        aria-label="Navegação administrativa"
        className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 pt-1"
      >
        {groups.map((group) => (
          <div key={group.heading}>
            <p className="px-2.5 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-muted-foreground/80">
              {group.heading}
            </p>
            <ul className="mt-1.5 space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      onClick={() => setMobileNavOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex h-8.5 items-center justify-between gap-2 rounded-md px-2.5 text-[0.8125rem] font-medium transition-colors",
                        active
                          ? "bg-secondary/90 font-semibold text-foreground ring-1 ring-inset ring-border/70 before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-primary"
                          : "text-muted-foreground hover:bg-secondary/55 hover:text-foreground",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={cn(
                            "size-4 shrink-0 transition-colors",
                            active ? "text-primary" : "text-muted-foreground",
                          )}
                          strokeWidth={2}
                          aria-hidden
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined ? (
                        <span
                          className={cn(
                            "inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1.5 text-[0.6875rem] font-semibold tabular-nums",
                            active
                              ? "bg-foreground text-background"
                              : "bg-secondary text-muted-foreground",
                          )}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3 space-y-2">
        <div className="flex items-center gap-2.5 rounded-lg bg-secondary/45 px-2.5 py-2 ring-1 ring-inset ring-border/60">
          <span
            aria-hidden
            className="relative grid size-7 shrink-0 place-items-center rounded-md bg-gradient-to-br from-primary/20 to-secondary text-xs font-bold text-foreground ring-1 ring-border"
          >
            {(operator.displayName || operator.email || "O").slice(0, 1).toUpperCase()}
            <span className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full bg-saving ring-2 ring-card" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-foreground">
              {operator.displayName || operator.email || "Operador"}
            </p>
            <p className="truncate text-[0.6875rem] text-muted-foreground">
              Perfil:{" "}
              <strong className="font-medium text-foreground">
                {operator.role === "owner" ? "Gestor (Owner)" : "Editor"}
              </strong>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <Link
            to="/"
            className="flex h-8 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-2 text-[0.75rem] font-medium text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground"
            title="Abrir vitrine pública"
          >
            <span className="truncate">Vitrine</span>
            <ArrowUpRight className="size-3 shrink-0" aria-hidden />
          </Link>

          <button
            type="button"
            disabled={signOut.isPending}
            aria-busy={signOut.isPending}
            onClick={() => signOut.mutate()}
            className="flex h-8 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-2 text-[0.75rem] font-medium text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive disabled:opacity-60"
            title="Sair do painel"
          >
            <LogOut className="size-3 shrink-0" aria-hidden />
            <span className="truncate">{signOut.isPending ? "Saindo…" : "Sair"}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      data-admin-theme={theme}
      className="theme-solaris admin-pro min-h-dvh bg-background text-foreground"
    >
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-primary-foreground"
      >
        Pular para o conteúdo operacional
      </a>

      {/* Banner transparente de ambiente */}
      {operator.mode === "local-sandbox" ? (
        <div
          role="region"
          aria-label="Aviso de ambiente local"
          className="border-b border-border bg-secondary/70 px-3 py-1.5 text-[0.6875rem] text-muted-foreground sm:px-4 sm:text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <p className="flex min-w-0 items-center gap-1.5">
              <ShieldAlert className="size-3.5 shrink-0 text-[var(--sol-strong)]" aria-hidden />
              <span className="min-w-0">
                <strong className="font-semibold text-foreground">
                  Ambiente local de desenvolvimento
                </strong>
                <span className="hidden sm:inline"> — dados persistidos localmente em </span>
                <span className="sm:hidden"> · </span>
                <code className="rounded bg-card px-1.5 py-0.5 font-mono text-[0.6875rem] text-foreground ring-1 ring-border">
                  .local-admin-data
                </code>
                <span className="hidden md:inline">
                  {" "}
                  (nenhuma alteração é enviada ao Supabase remoto).
                </span>
              </span>
            </p>
            {onSwitchLocalPersona ? (
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="text-[0.6875rem] font-medium text-muted-foreground">
                  Testar papel:
                </span>
                <div className="inline-flex items-center rounded-md bg-card p-0.5 ring-1 ring-border">
                  {(
                    [
                      { id: "owner", label: "Gestora" },
                      { id: "editor", label: "Editor" },
                      { id: "consumer", label: "Sem acesso" },
                    ] as const
                  ).map((item) => {
                    const active = operator.role === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={switchingPersona}
                        onClick={() => onSwitchLocalPersona(item.id)}
                        className={cn(
                          "rounded px-2 py-0.5 text-[0.6875rem] font-medium transition-colors",
                          active
                            ? "bg-foreground text-background shadow-2xs"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="flex min-h-[calc(100dvh-2.5rem)]">
        {/* Sidebar Desktop */}
        <aside className="hidden w-60 shrink-0 border-r border-border bg-card lg:block">
          <div className="sticky top-0 h-dvh">{sidebarContent}</div>
        </aside>

        {/* Drawer Mobile */}
        <Dialog.Root open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm lg:hidden" />
            <Dialog.Content
              aria-describedby={undefined}
              className="theme-solaris admin-pro fixed inset-y-0 left-0 z-50 h-full w-72 max-w-[85vw] border-r border-border bg-card shadow-xl lg:hidden"
            >
              <Dialog.Title className="sr-only">Menu administrativo</Dialog.Title>
              {sidebarContent}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        {/* Área Principal */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-border bg-card/80 px-3.5 py-2.5 backdrop-blur-xl sm:px-6 lg:px-8">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <div className="flex min-w-0 items-center justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(true)}
                    aria-label="Abrir navegação administrativa"
                    className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-secondary lg:hidden"
                  >
                    <Menu className="size-4" aria-hidden />
                  </button>
                  <div className="min-w-0">
                    <h1 className="truncate text-base font-semibold tracking-[-0.02em] text-foreground sm:text-lg">
                      {title}
                    </h1>
                    {subtitle ? (
                      <p className="mt-0.5 truncate text-[0.75rem] text-muted-foreground">
                        {subtitle}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Toggle de tema fixo à direita no mobile */}
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
                  aria-pressed={theme === "dark"}
                  title={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
                  className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:hidden"
                >
                  {theme === "dark" ? (
                    <Sun className="size-4" aria-hidden />
                  ) : (
                    <Moon className="size-4" aria-hidden />
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                {actions}
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
                  aria-pressed={theme === "dark"}
                  title={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
                  className="hidden h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:inline-flex"
                >
                  {theme === "dark" ? (
                    <Sun className="size-3.5" aria-hidden />
                  ) : (
                    <Moon className="size-3.5" aria-hidden />
                  )}
                  <span>{theme === "dark" ? "Claro" : "Escuro"}</span>
                </button>
              </div>
            </div>
          </header>

          <main
            id="admin-main"
            className="min-w-0 flex-1 px-3.5 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8"
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

/**
 * Estado explícito de acesso negado ou não autenticado no painel administrativo.
 */
export function AdminAccessGate({
  operator,
  onSwitchLocalPersona,
}: {
  readonly operator: AdminOperatorContext;
  readonly onSwitchLocalPersona?: (persona: LocalSandboxPersona) => void;
}) {
  const { theme } = useAdminTheme();
  const signOut = useAdminSignOut();

  return (
    <div
      data-admin-theme={theme}
      className="theme-solaris admin-pro flex min-h-dvh items-center justify-center bg-background px-4 py-12 text-foreground"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-7 shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-3 py-1 text-xs font-bold text-destructive">
          <ShieldAlert className="size-3.5" aria-hidden />
          {operator.authenticated ? "Acesso restrito" : "Sessão necessária"}
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">
          {operator.authenticated
            ? "Sua conta não possui acesso operacional"
            : "Entre para acessar a Central de Operações"}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
          {operator.authenticated
            ? "O acesso ao painel administrativo exige permissão ativa (Gestor ou Editor) registrada no servidor. Contas comuns de consumidores não podem visualizar rascunhos ou operar o catálogo."
            : "Faça login com uma conta de operador autorizada para gerenciar capturas, rascunhos e publicações."}
        </p>

        <div className="mt-6 flex flex-wrap gap-2.5">
          {!operator.authenticated ? (
            <Link
              to="/admin/login"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground"
            >
              Entrar no painel
            </Link>
          ) : (
            <button
              type="button"
              disabled={signOut.isPending}
              aria-busy={signOut.isPending}
              onClick={() => signOut.mutate()}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-60"
            >
              {signOut.isPending ? "Saindo…" : "Sair e entrar com outro e-mail"}
            </button>
          )}
          <Link
            to="/"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground hover:border-primary"
          >
            Voltar para a vitrine
          </Link>
        </div>

        {operator.mode === "local-sandbox" && onSwitchLocalPersona ? (
          <div className="mt-6 border-t border-border pt-4">
            <p className="text-xs font-semibold text-muted-foreground">
              Sandbox local de desenvolvimento: restaurar perfil de teste
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => onSwitchLocalPersona("owner")}
                className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground"
              >
                Entrar como Gestora (Owner)
              </button>
              <button
                type="button"
                onClick={() => onSwitchLocalPersona("editor")}
                className="rounded-lg border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground"
              >
                Entrar como Editor
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
