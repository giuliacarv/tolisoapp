import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { AdminWorkspaceSnapshot } from "@/services/admin-operations.server";
import { testAiConnection } from "@/services/admin-service";

interface AiSettingsSectionProps {
  readonly snapshot: AdminWorkspaceSnapshot;
  readonly canManage: boolean;
  readonly onRefresh: () => Promise<void>;
}

export function AiSettingsSection({ snapshot, canManage, onRefresh }: AiSettingsSectionProps) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    readonly ok: boolean;
    readonly message: string;
  } | null>(null);

  const { aiStatus, aiHealth, metrics } = snapshot;
  const activeHealth = aiStatus.provider ? aiHealth[aiStatus.provider] : undefined;

  const aiCallRatio =
    aiStatus.maxCallsPerDay > 0
      ? Math.min(100, Math.round((metrics.aiCallsToday / aiStatus.maxCallsPerDay) * 100))
      : 0;
  const aiBudgetRatio =
    aiStatus.dailyBudgetUsd > 0
      ? Math.min(100, Math.round((metrics.aiReservedCostUsdToday / aiStatus.dailyBudgetUsd) * 100))
      : 0;

  async function handleTestActiveProvider() {
    if (!canManage || !aiStatus.enabled || testing) return;
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testAiConnection();
      setTestResult(
        res.kind === "ok"
          ? { ok: res.data.ok, message: res.data.message }
          : { ok: false, message: res.message },
      );
      await onRefresh();
    } catch {
      setTestResult({
        ok: false,
        message: "Não foi possível testar a conexão com o provedor no servidor.",
      });
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="heading-ai-settings"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2
              id="heading-ai-settings"
              className="flex items-center gap-2 text-base font-semibold text-foreground"
            >
              <Cpu className="size-4 text-[var(--sol-strong)]" aria-hidden />
              IA editorial e integrações LLM
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Leitura em tempo real da configuração do servidor. Chaves de API nunca são editadas ou
              expostas no navegador.
            </p>
          </div>

          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-semibold",
              aiStatus.enabled
                ? "bg-saving/12 text-saving"
                : aiStatus.available
                  ? "bg-amber/20 text-foreground"
                  : "bg-secondary text-muted-foreground",
            )}
          >
            {aiStatus.enabled
              ? aiStatus.tier === "local"
                ? "Ativa (Local)"
                : aiStatus.tier === "free"
                  ? "Ativa (Faixa gratuita)"
                  : "Ativa (Paga)"
              : aiStatus.available
                ? "Configurada (desativada)"
                : "Não configurada"}
          </span>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-border bg-background p-4 space-y-3">
            <dl className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Provedor selecionado</dt>
                <dd className="truncate font-semibold text-foreground">{aiStatus.providerLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Modelo configurado</dt>
                <dd className="truncate font-mono font-semibold text-foreground">
                  {aiStatus.model}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Provedores detectados no ambiente</dt>
                <dd className="font-semibold tabular-nums text-foreground">
                  {aiStatus.configuredProviders.length} de {aiStatus.catalog.length}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Última verificação de saúde</dt>
                <dd
                  className={cn(
                    "font-semibold",
                    activeHealth?.ok === true
                      ? "text-saving"
                      : activeHealth?.ok === false
                        ? "text-destructive"
                        : "text-muted-foreground",
                  )}
                >
                  {activeHealth?.ok === true
                    ? `OK${activeHealth.latencyMs !== null ? ` (${activeHealth.latencyMs} ms)` : ""}`
                    : activeHealth?.ok === false
                      ? "Falha na última verificação"
                      : "Ainda não testada"}
                </dd>
              </div>
            </dl>

            <div className="space-y-2.5 border-t border-border pt-3 text-xs">
              <div>
                <div className="flex items-center justify-between tabular-nums">
                  <span className="text-muted-foreground">Chamadas hoje</span>
                  <span className="font-semibold text-foreground">
                    {metrics.aiCallsToday} / {aiStatus.maxCallsPerDay}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${aiCallRatio}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between tabular-nums">
                  <span className="text-muted-foreground">Orçamento reservado hoje (USD)</span>
                  <span className="font-semibold text-foreground">
                    ${metrics.aiReservedCostUsdToday.toFixed(4)} / $
                    {aiStatus.dailyBudgetUsd.toFixed(2)}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${aiBudgetRatio}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-background p-4">
            <div className="space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <ShieldCheck className="size-4 text-saving" aria-hidden />
                Travas editoriais permanentes
              </h3>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                <li>
                  • A IA apenas sugere título, descrição limpa, destaques, categoria e tags em
                  rascunhos.
                </li>
                <li>
                  • Validação Zod impede fisicamente alteração de preço, desconto, estoque ou
                  validade.
                </li>
                <li>
                  • Habilitação exige opt-in explícito no servidor (
                  <code className="font-mono text-[0.7rem]">ADMIN_AI_ENRICHMENT_ENABLED=true</code>
                  ).
                </li>
                <li>
                  • Campos editados manualmente ficam travados e nunca são sobrescritos por IA.
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <button
                type="button"
                disabled={!canManage || !aiStatus.enabled || testing}
                onClick={() => void handleTestActiveProvider()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {testing ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                ) : (
                  <Sparkles className="size-3.5" aria-hidden />
                )}
                {testing
                  ? "Testando conexão…"
                  : aiStatus.enabled
                    ? "Testar provedor ativo"
                    : "Ative no servidor para testar"}
              </button>

              <Link
                to="/admin/ia"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary/70"
              >
                Ver catálogo completo de provedores
                <ArrowUpRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </div>
        </div>

        {testResult ? (
          <p
            role={testResult.ok ? "status" : "alert"}
            className={cn(
              "mt-4 flex items-start gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold",
              testResult.ok ? "bg-saving/12 text-saving" : "bg-destructive/10 text-destructive",
            )}
          >
            {testResult.ok ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
            ) : (
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            )}
            <span>{testResult.message}</span>
          </p>
        ) : null}
      </section>
    </div>
  );
}
