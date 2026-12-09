import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  ShieldCheck,
} from "lucide-react";

import { SITE_NAME, SITE_URL } from "@/config/site";
import { buildSanitizedConfigExport } from "@/domain/admin/settings";
import type { AdminWorkspaceSnapshot } from "@/services/admin-operations.server";

interface SystemSecuritySectionProps {
  readonly snapshot: AdminWorkspaceSnapshot;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SystemSecuritySection({ snapshot }: SystemSecuritySectionProps) {
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const recentSettingsEvents = useMemo(
    () =>
      snapshot.events
        .filter(
          (ev) =>
            ev.entityType === "settings" ||
            ev.entityType === "store" ||
            ev.entityType === "category",
        )
        .slice(0, 6),
    [snapshot.events],
  );

  function handleExportConfig() {
    const payload = buildSanitizedConfigExport({
      mode: snapshot.operator.mode,
      workspaceSettings: snapshot.workspaceSettings,
      operatingCosts: snapshot.operatingCosts,
      stores: snapshot.stores,
      categories: snapshot.categories,
      aiProviderLabel: snapshot.aiStatus.providerLabel,
      aiEnabled: snapshot.aiStatus.enabled,
      aiTier: snapshot.aiStatus.tier,
    });

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pescaoferta-admin-config-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setExportStatus("Snapshot sanitizado de configurações exportado com sucesso.");
  }

  return (
    <div className="space-y-6">
      {/* Ambiente e armazenamento de mídia */}
      <section
        aria-labelledby="heading-system-env"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2
              id="heading-system-env"
              className="flex items-center gap-2 text-base font-semibold text-foreground"
            >
              <Database className="size-4 text-[var(--sol-strong)]" aria-hidden />
              Ambiente, mídia e exportação
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Diagnóstico somente leitura da infraestrutura conectada ao painel administrativo.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportConfig}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-xs font-semibold text-foreground hover:bg-secondary/70"
          >
            <Download className="size-3.5" aria-hidden />
            Exportar configuração (JSON)
          </button>
        </div>

        {exportStatus ? (
          <p
            role="status"
            className="mt-3 flex items-center gap-2 rounded-lg bg-saving/12 px-3 py-2 text-xs font-semibold text-saving"
          >
            <CheckCircle2 className="size-3.5 shrink-0" aria-hidden />
            {exportStatus}
          </p>
        ) : null}

        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-border bg-background p-3.5">
            <dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
              Persistência ativa
            </dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {snapshot.operator.mode === "supabase" ? "Supabase (RPC)" : "Local Sandbox"}
            </dd>
            <p className="mt-0.5 font-mono text-[0.6875rem] text-muted-foreground">
              {snapshot.operator.mode === "supabase"
                ? "admin_private.workspace"
                : ".local-admin-data/operations.json"}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-background p-3.5">
            <dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
              Marca e origem pública
            </dt>
            <dd className="mt-1 truncate text-sm font-semibold text-foreground">{SITE_NAME}</dd>
            <p className="mt-0.5 truncate font-mono text-[0.6875rem] text-muted-foreground">
              {SITE_URL || "Origem relativa (VITE_SITE_URL vazio)"}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-background p-3.5">
            <dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
              Mídia editorial enviada
            </dt>
            <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold tabular-nums text-foreground">
              <HardDrive className="size-3.5 text-[var(--sol-strong)]" aria-hidden />
              {snapshot.mediaSummary.totalCount} arquivo(s)
            </dd>
            <p className="mt-0.5 text-[0.6875rem] tabular-nums text-muted-foreground">
              Total: {formatBytes(snapshot.mediaSummary.totalBytes)}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-background p-3.5">
            <dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
              Política de upload
            </dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">JPEG, PNG e WebP</dd>
            <p className="mt-0.5 text-[0.6875rem] text-muted-foreground">
              Máx. 5 MB · 6000px · 24 MP · sem SVG/HTML
            </p>
          </div>
        </dl>
      </section>

      {/* Controles de segurança ativos */}
      <section
        aria-labelledby="heading-system-security"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="border-b border-border pb-4">
          <h2
            id="heading-system-security"
            className="flex items-center gap-2 text-base font-semibold text-foreground"
          >
            <ShieldCheck className="size-4 text-saving" aria-hidden />
            Garantias de segurança do painel
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Aplicadas em todas as rotas <code className="font-mono">/admin/*</code> e funções de
            servidor.
          </p>
        </div>

        <ul className="mt-4 grid gap-2.5 text-xs text-muted-foreground sm:grid-cols-2">
          {[
            "Cabeçalhos Cache-Control: private, no-store e Referrer-Policy: no-referrer em respostas administrativas.",
            "Sessão autenticada por cookies HttpOnly e defesa CSRF em mutações POST via createServerFn.",
            "Imagens enviadas permanecem no bucket privado (catalog-editorial) até confirmação de direitos na publicação.",
            "Trilha de auditoria append-only: eventos anteriores não podem ser apagados nem reescritos.",
          ].map((item) => (
            <li
              key={item}
              className="flex items-start gap-2 rounded-lg border border-border bg-background p-3"
            >
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-saving" aria-hidden />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Auditoria recente de configurações */}
      <section
        aria-labelledby="heading-system-audit"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div>
            <h2
              id="heading-system-audit"
              className="flex items-center gap-2 text-base font-semibold text-foreground"
            >
              <Activity className="size-4 text-[var(--sol-strong)]" aria-hidden />
              Alterações recentes de configurações e taxonomia
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Últimos eventos registrados em configurações, lojas e categorias.
            </p>
          </div>
          <Link
            to="/admin/atividade"
            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
          >
            Ver auditoria completa
            <ArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        </div>

        {recentSettingsEvents.length === 0 ? (
          <p className="mt-4 rounded-lg border border-border bg-background p-4 text-xs text-muted-foreground">
            Nenhuma alteração de configuração, loja ou categoria registrada ainda nesta sessão.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-lg border border-border bg-background">
            {recentSettingsEvents.map((ev) => (
              <li
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">
                    {ev.action} ·{" "}
                    <span className="font-normal text-muted-foreground">{ev.reason}</span>
                  </p>
                  <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
                    {ev.actorName} ({ev.actorRole === "owner" ? "Gestor" : "Editor"}) ·{" "}
                    <code className="font-mono">{ev.entityId}</code>
                  </p>
                </div>
                <span className="shrink-0 tabular-nums text-[0.7rem] text-muted-foreground">
                  {new Date(ev.createdAt).toLocaleString("pt-BR")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
