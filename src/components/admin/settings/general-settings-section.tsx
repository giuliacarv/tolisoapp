import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowUpRight,
  Box,
  CheckCircle2,
  Cpu,
  Inbox,
  LayoutDashboard,
  LogOut,
  Moon,
  Send,
  Shield,
  ShieldAlert,
  Sun,
  Tag,
  Ticket,
  UserCheck,
  XCircle,
} from "lucide-react";

import { useAdminSignOut } from "@/hooks/use-admin-operations";
import { useAdminTheme } from "@/hooks/use-admin-theme";
import { cn } from "@/lib/utils";
import type { LocalSandboxPersona } from "@/services/admin-auth.server";
import type { AdminWorkspaceSnapshot } from "@/services/admin-operations.server";

interface GeneralSettingsSectionProps {
  readonly snapshot: AdminWorkspaceSnapshot;
  readonly onSwitchLocalPersona: (persona: LocalSandboxPersona) => void;
  readonly switchingPersona: boolean;
}

const CAPABILITY_MATRIX = [
  { label: "Capturar oportunidades e processar fila", editor: true, owner: true },
  { label: "Criar, editar e duplicar rascunhos de ofertas", editor: true, owner: true },
  { label: "Registrar conferência comercial humana", editor: true, owner: true },
  { label: "Enviar imagens privadas para rascunhos", editor: true, owner: true },
  {
    label: "Gerar peças de distribuição (WhatsApp/Telegram/Instagram/SEO)",
    editor: true,
    owner: true,
  },
  { label: "Publicar, pausar ou arquivar ofertas e cupons na vitrine", editor: false, owner: true },
  {
    label: "Gerenciar lojas, categorias, custos e configurações do painel",
    editor: false,
    owner: true,
  },
  { label: "Executar teste explícito de conexão com provedores LLM", editor: false, owner: true },
] as const;

export function GeneralSettingsSection({
  snapshot,
  onSwitchLocalPersona,
  switchingPersona,
}: GeneralSettingsSectionProps) {
  const { theme, setTheme } = useAdminTheme();
  const signOut = useAdminSignOut();
  const { operator, metrics } = snapshot;

  const activeStoresCount = snapshot.stores.filter((s) => s.active).length;
  const activeCategoriesCount = snapshot.categories.filter((c) => c.active).length;
  const activeCouponsCount = snapshot.coupons.filter((c) => c.status === "published").length;

  const connectedModules = [
    {
      to: "/admin" as const,
      title: "Visão geral",
      stat: `${metrics.publishedVisibleCount} visíveis · ${metrics.expiring24hCount} expirando 24h`,
      icon: LayoutDashboard,
    },
    {
      to: "/admin/captura" as const,
      title: "Central de captura",
      stat: `${metrics.pendingCaptureCount} pendente(s) · ${snapshot.captures.length} no histórico`,
      icon: Inbox,
    },
    {
      to: "/admin/ofertas" as const,
      title: "Ofertas e rascunhos",
      stat: `${metrics.draftsInProgressCount} rascunho(s) · ${snapshot.publishedOffers.length} publicada(s)`,
      icon: Tag,
    },
    {
      to: "/admin/produtos" as const,
      title: "Produtos base",
      stat: `${snapshot.canonicalProducts.length} produto(s) canônico(s)`,
      icon: Box,
    },
    {
      to: "/admin/cupons" as const,
      title: "Cupons editoriais",
      stat: `${activeCouponsCount} publicado(s) · ${snapshot.coupons.length} total`,
      icon: Ticket,
    },
    {
      to: "/admin/ia" as const,
      title: "Integrações LLM",
      stat: snapshot.aiStatus.enabled
        ? `${snapshot.aiStatus.providerLabel} ativo`
        : `${snapshot.aiStatus.configuredProviders.length} detectado(s) · desligada`,
      icon: Cpu,
    },
    {
      to: "/admin/distribuicao" as const,
      title: "Distribuição",
      stat: `${activeStoresCount} loja(s) · ${activeCategoriesCount} categoria(s) ativas`,
      icon: Send,
    },
    {
      to: "/admin/atividade" as const,
      title: "Auditoria e histórico",
      stat: `${snapshot.events.length} evento(s) recentes`,
      icon: Activity,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Perfil e Sessão */}
      <section
        aria-labelledby="heading-general-profile"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-start gap-3">
            <span
              aria-hidden
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary/20 to-secondary text-base font-bold text-foreground ring-1 ring-border"
            >
              {(operator.displayName || operator.email || "O").slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <h2
                id="heading-general-profile"
                className="flex items-center gap-2 text-base font-semibold text-foreground"
              >
                <UserCheck className="size-4 text-[var(--sol-strong)]" aria-hidden />
                Conta operacional e sessão
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Identidade validada no servidor a cada requisição; papéis nunca são atribuídos no
                navegador.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={signOut.isPending}
            aria-busy={signOut.isPending}
            onClick={() => signOut.mutate()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive disabled:opacity-60"
          >
            <LogOut className="size-3.5" aria-hidden />
            {signOut.isPending ? "Encerrando sessão…" : "Sair do painel"}
          </button>
        </div>

        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-border bg-background p-3.5">
            <dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
              Operador
            </dt>
            <dd className="mt-1 truncate text-sm font-semibold text-foreground">
              {operator.displayName || "Operador autorizado"}
            </dd>
          </div>

          <div className="rounded-lg border border-border bg-background p-3.5">
            <dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
              E-mail autenticado
            </dt>
            <dd className="mt-1 truncate font-mono text-xs font-semibold text-foreground">
              {operator.email || "Sem e-mail público"}
            </dd>
          </div>

          <div className="rounded-lg border border-border bg-background p-3.5">
            <dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
              Perfil RBAC
            </dt>
            <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold",
                  operator.role === "owner"
                    ? "bg-saving/12 text-saving"
                    : "bg-secondary text-foreground",
                )}
              >
                {operator.role === "owner" ? "Gestor (Owner)" : "Editor"}
              </span>
            </dd>
          </div>

          <div className="rounded-lg border border-border bg-background p-3.5">
            <dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
              Modo do backend
            </dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {operator.mode === "supabase" ? "Supabase conectado" : "Sandbox local"}
            </dd>
          </div>
        </dl>

        {operator.mode === "local-sandbox" ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/45 p-3.5">
            <div className="flex items-start gap-2.5 text-xs">
              <ShieldAlert
                className="mt-0.5 size-4 shrink-0 text-[var(--sol-strong)]"
                aria-hidden
              />
              <div>
                <p className="font-semibold text-foreground">
                  Alternância de perfil no sandbox local
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  Disponível somente em desenvolvimento local sem Supabase para validar o bloqueio
                  de permissões por papel.
                </p>
              </div>
            </div>
            <div className="inline-flex items-center rounded-lg bg-card p-1 ring-1 ring-border">
              {(
                [
                  { id: "owner", label: "Gestora (Owner)" },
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
                    aria-pressed={active}
                    onClick={() => onSwitchLocalPersona(item.id)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                      active
                        ? "bg-foreground text-background"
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
      </section>

      {/* Aparência do Painel */}
      <section
        aria-labelledby="heading-general-appearance"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="border-b border-border pb-4">
          <h2
            id="heading-general-appearance"
            className="flex items-center gap-2 text-base font-semibold text-foreground"
          >
            {theme === "dark" ? (
              <Moon className="size-4 text-[var(--sol-strong)]" aria-hidden />
            ) : (
              <Sun className="size-4 text-[var(--sol-strong)]" aria-hidden />
            )}
            Aparência do painel administrativo
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Preferência local deste navegador para todas as telas de{" "}
            <code className="font-mono">/admin</code> (não altera o tema Solaris da vitrine
            pública).
          </p>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(
            [
              {
                id: "light",
                title: "Solaris Claro",
                desc: "Superfícies claras de alta leitura para sessões diurnas de curadoria.",
                icon: Sun,
                swatchBg: "bg-[#f8f9fc] border-[#e2e5ef]",
                swatchCard: "bg-white border-[#e2e5ef]",
              },
              {
                id: "dark",
                title: "Operacional Escuro",
                desc: "Contraste WCAG AA/AAA com baixa luminosidade para operação prolongada.",
                icon: Moon,
                swatchBg: "bg-[#191b22] border-[#2e3240]",
                swatchCard: "bg-[#232631] border-[#34394a]",
              },
            ] as const
          ).map((option) => {
            const Icon = option.icon;
            const selected = theme === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setTheme(option.id)}
                className={cn(
                  "flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all",
                  selected
                    ? "border-primary bg-[var(--sol-soft)]/50 ring-1 ring-primary/30"
                    : "border-border bg-background hover:bg-secondary/50",
                )}
              >
                <div
                  aria-hidden
                  className={cn(
                    "grid h-12 w-16 shrink-0 grid-cols-3 gap-1 rounded-lg border p-1.5",
                    option.swatchBg,
                  )}
                >
                  <div className={cn("col-span-1 rounded-sm border", option.swatchCard)} />
                  <div className="col-span-2 flex flex-col gap-1">
                    <div className="h-2 w-full rounded-sm bg-primary/80" />
                    <div className={cn("flex-1 rounded-sm border", option.swatchCard)} />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <Icon className="size-3.5 text-[var(--sol-strong)]" aria-hidden />
                      {option.title}
                    </span>
                    {selected ? (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[0.65rem] font-semibold text-primary-foreground">
                        Ativo
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {option.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Mapa integrado dos módulos do /admin */}
      <section
        aria-labelledby="heading-general-modules"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="border-b border-border pb-4">
          <h2 id="heading-general-modules" className="text-base font-semibold text-foreground">
            Módulos integrados do painel
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Resumo em tempo real de todas as áreas conectadas a estas configurações.
          </p>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {connectedModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.to}
                to={mod.to}
                className="group flex flex-col justify-between gap-2 rounded-lg border border-border bg-background p-3.5 transition-colors hover:border-foreground/20 hover:bg-secondary/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                    <Icon className="size-3.5 text-[var(--sol-strong)]" aria-hidden />
                    {mod.title}
                  </span>
                  <ArrowUpRight
                    className="size-3.5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground"
                    aria-hidden
                  />
                </div>
                <p className="text-[0.7rem] leading-snug text-muted-foreground tabular-nums">
                  {mod.stat}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Matriz de permissões RBAC */}
      <section
        aria-labelledby="heading-general-rbac"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="border-b border-border pb-4">
          <h2
            id="heading-general-rbac"
            className="flex items-center gap-2 text-base font-semibold text-foreground"
          >
            <Shield className="size-4 text-saving" aria-hidden />
            Permissões por papel (RBAC)
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Validado no servidor e nas RPCs do banco (
            <code className="font-mono">catalog_operators</code>). Promoção de novos operadores
            exige procedimento controlado fora do navegador.
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[30rem] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="pb-2.5 pr-4">
                  Capacidade operacional
                </th>
                <th scope="col" className="pb-2.5 px-3 text-center">
                  Editor
                </th>
                <th scope="col" className="pb-2.5 pl-3 text-center">
                  Gestor (Owner)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {CAPABILITY_MATRIX.map((row) => (
                <tr key={row.label}>
                  <td className="py-2.5 pr-4 font-medium text-foreground">{row.label}</td>
                  <td className="py-2.5 px-3 text-center">
                    {row.editor ? (
                      <CheckCircle2
                        className="mx-auto size-4 text-saving"
                        aria-label="Permitido para Editor"
                      />
                    ) : (
                      <XCircle
                        className="mx-auto size-4 text-muted-foreground/50"
                        aria-label="Restrito ao Gestor"
                      />
                    )}
                  </td>
                  <td className="py-2.5 pl-3 text-center">
                    <CheckCircle2
                      className="mx-auto size-4 text-saving"
                      aria-label="Permitido para Gestor"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
