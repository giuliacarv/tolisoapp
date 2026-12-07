/**
 * WORKSPACE OPERACIONAL (`/admin`) — CENTRAL INTELIGENTE DE OPERAÇÕES
 * ---------------------------------------------------------------------------
 * Responde imediatamente: o que fazer agora, pendências críticas, ofertas
 * expirando, extrações incompletas, duplicidades e retomada de rascunhos.
 */

import { useRef, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileEdit,
  Inbox,
  Plus,
  Send,
  Sparkles,
  Ticket,
} from "lucide-react";

import { DraftStatusBadge, VisibilityBadge } from "@/components/admin/admin-badges";
import { useAdminOutlet } from "@/components/admin/admin-context";
import { AdminShell } from "@/components/admin/admin-shell";
import { diagnosePublicVisibility, evaluateOfferReadiness } from "@/domain/admin/offer-validation";
import { createManualDraft } from "@/services/admin-service";
import { formatBRL, formatDateBR } from "@/lib/format";

export const Route = createFileRoute("/admin/")({
  component: AdminOverviewPage,
});

const panel = "min-w-0 rounded-xl border border-border bg-card";
const panelHeader =
  "flex flex-wrap items-start justify-between gap-2 border-b border-border px-4 py-3.5 sm:px-5 sm:py-4";
const panelTitle = "text-[0.9375rem] font-semibold tracking-[-0.015em] text-foreground";
const panelDesc = "mt-0.5 text-xs text-muted-foreground";
const panelLink =
  "shrink-0 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground";

function KpiCard({
  to,
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  liveDot,
}: {
  readonly to: "/admin/captura" | "/admin/ofertas";
  readonly label: string;
  readonly value: number;
  readonly hint: string;
  readonly icon: typeof Inbox;
  readonly tone?: "default" | "accent" | "success";
  readonly liveDot?: boolean;
}) {
  const activeAccent = tone === "accent" && value > 0;
  const activeSuccess = tone === "success" && (value > 0 || liveDot);

  return (
    <Link
      to={to}
      className={`${panel} group relative flex flex-col overflow-hidden p-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-foreground/20 hover:[box-shadow:var(--admin-card-shadow-hover)] sm:p-4`}
    >
      {activeAccent ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary/80 via-primary to-primary/20"
        />
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <span
          className={`grid size-7 shrink-0 place-items-center rounded-md ring-1 ring-inset transition-colors ${
            activeAccent
              ? "bg-[var(--sol-soft)] text-[var(--sol-strong)] ring-primary/20"
              : activeSuccess
                ? "bg-saving/12 text-saving ring-saving/20"
                : "bg-secondary text-muted-foreground ring-border/70"
          }`}
        >
          <Icon className="size-3.5" aria-hidden />
        </span>
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-2 sm:mt-3">
        <p className="text-[1.625rem] font-bold leading-none tracking-[-0.03em] tabular-nums text-foreground sm:text-[2rem]">
          {value}
        </p>
        <ArrowUpRight
          className="size-3.5 text-muted-foreground/60 opacity-0 transition-all duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground group-hover:opacity-100"
          aria-hidden
        />
      </div>
      <p className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
        {liveDot ? <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-saving" /> : null}
        <span className="truncate">{hint}</span>
      </p>
    </Link>
  );
}

function Stat({
  label,
  value,
  hint,
  muted,
  progress,
  className,
}: {
  label: string;
  value: string;
  hint: string;
  muted?: boolean;
  progress?: number | null;
  className?: string;
}) {
  const clamped =
    progress !== undefined && progress !== null ? Math.max(0, Math.min(100, progress)) : null;

  return (
    <div
      className={`flex min-w-0 flex-col justify-between px-4 py-3.5 sm:px-5 sm:py-4 ${className ?? ""}`}
    >
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div>
        <p
          className={
            muted
              ? "mt-2 text-sm font-medium text-muted-foreground"
              : "mt-2 text-xl font-bold tracking-[-0.02em] tabular-nums text-foreground"
          }
        >
          {value}
        </p>
        {clamped !== null ? (
          <div aria-hidden className="mt-2 h-1 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className={`h-full rounded-full transition-all ${
                clamped >= 70 ? "bg-saving" : clamped >= 30 ? "bg-primary" : "bg-amber"
              }`}
              style={{ width: `${Math.max(clamped, clamped > 0 ? 4 : 0)}%` }}
            />
          </div>
        ) : null}
      </div>
      <p className="mt-2 text-[0.6875rem] leading-snug text-muted-foreground tabular-nums">
        {hint}
      </p>
    </div>
  );
}

function AdminOverviewPage() {
  const { snapshot, refresh, onSwitchLocalPersona, switchingPersona } = useAdminOutlet();
  const navigate = useNavigate();
  const [creatingManual, setCreatingManual] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  const { metrics, operator, captures, drafts, publishedOffers, stores, categories } = snapshot;
  const storeMap = new Map(stores.map((s) => [s.id, s]));
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const activeDrafts = drafts.filter((d) => d.status !== "archived" && d.status !== "published");
  const nextReviewDraft = activeDrafts[0] ?? null;

  // Ofertas publicadas que precisam de atenção imediata (expirando em 24h ou fora da vitrine)
  const now = new Date();
  const in24h = now.getTime() + 24 * 60 * 60 * 1000;
  const attentionOffers = publishedOffers
    .map((offer) => {
      const diag = diagnosePublicVisibility(offer, {
        storeActive: storeMap.get(offer.payload.storeId)?.active,
        categoryActive: catMap.get(offer.payload.categoryId)?.active,
        now,
      });
      const expMs = Date.parse(offer.expiresAt);
      const expiringSoon =
        diag.visibleOnSite && Number.isFinite(expMs) && expMs > now.getTime() && expMs <= in24h;
      return { offer, diag, expiringSoon };
    })
    .filter(
      (item) =>
        item.expiringSoon || (!item.diag.visibleOnSite && item.offer.status === "published"),
    )
    .slice(0, 5);

  const workQueue = [
    {
      label: "Conferir ofertas expirando nas próximas 24h",
      count: metrics.expiring24hCount,
      to: "/admin/ofertas" as const,
      tone: metrics.expiring24hCount > 0 ? "urgent" : "calm",
    },
    {
      label: "Revisar extrações incompletas ou com falha",
      count: metrics.incompleteCaptureCount,
      to: "/admin/captura" as const,
      tone: metrics.incompleteCaptureCount > 0 ? "urgent" : "calm",
    },
    {
      label: "Resolver possíveis duplicidades na captura",
      count: metrics.duplicateCaptureCount,
      to: "/admin/captura" as const,
      tone: metrics.duplicateCaptureCount > 0 ? "warn" : "calm",
    },
    {
      label: "Concluir revisão de rascunhos prontos",
      count: metrics.awaitingReviewCount,
      to: "/admin/ofertas" as const,
      tone: metrics.awaitingReviewCount > 0 ? "warn" : "calm",
    },
    {
      label: "Reverificar ofertas publicadas invisíveis na vitrine",
      count: metrics.publishedNeedsAttentionCount,
      to: "/admin/ofertas" as const,
      tone: metrics.publishedNeedsAttentionCount > 0 ? "urgent" : "calm",
    },
  ];

  const manualRequestId = useRef(crypto.randomUUID());

  async function handleStartManual() {
    setCreatingManual(true);
    setManualError(null);
    try {
      const res = await createManualDraft({ data: { requestId: manualRequestId.current } });
      if (res.kind === "ok") {
        await refresh();
        await navigate({ to: "/admin/ofertas/$id", params: { id: res.data.id } });
        manualRequestId.current = crypto.randomUUID();
      } else {
        setManualError(res.message);
      }
    } catch {
      setManualError(
        "Não foi possível abrir o rascunho. Tente novamente; a tentativa será retomada com segurança.",
      );
    } finally {
      setCreatingManual(false);
    }
  }

  return (
    <AdminShell
      operator={operator}
      metrics={metrics}
      onSwitchLocalPersona={onSwitchLocalPersona}
      switchingPersona={switchingPersona}
      title="Central de operações"
      subtitle="Prioridades do dia, fila inteligente de curadoria e retomada rápida de cadastros."
      actions={
        <>
          <button
            type="button"
            disabled={creatingManual}
            onClick={() => void handleStartManual()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary disabled:opacity-50"
          >
            <Plus className="size-4" aria-hidden />
            {creatingManual ? "Criando…" : "Cadastro manual"}
          </button>
          <Link
            to="/admin/captura"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95"
          >
            <Inbox className="size-4" aria-hidden />
            Capturar oportunidades
          </Link>
        </>
      }
    >
      {manualError ? (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {manualError}
        </p>
      ) : null}
      <div className="mx-auto max-w-7xl space-y-6">
        <section
          aria-label="Resumo operacional"
          className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
        >
          <KpiCard
            to="/admin/captura"
            label="Novas oportunidades"
            value={metrics.pendingCaptureCount}
            hint="na fila de captura e triagem"
            icon={Inbox}
            tone="accent"
          />
          <KpiCard
            to="/admin/ofertas"
            label="Aguardando revisão"
            value={metrics.awaitingReviewCount}
            hint={`${metrics.draftsInProgressCount} rascunho(s) ativos no total`}
            icon={FileEdit}
            tone="accent"
          />
          <KpiCard
            to="/admin/ofertas"
            label="Expiram em 24h"
            value={metrics.expiring24hCount}
            hint={`${metrics.publishedNeedsAttentionCount} fora da vitrine`}
            icon={Clock}
            tone="accent"
          />
          <KpiCard
            to="/admin/ofertas"
            label="Publicadas hoje"
            value={metrics.publishedTodayCount}
            hint={`${metrics.publishedVisibleCount} visíveis na vitrine agora`}
            icon={CheckCircle2}
            tone="success"
            liveDot={metrics.publishedVisibleCount > 0}
          />
        </section>

        <div className="grid gap-6 lg:grid-cols-5">
          <section className={`${panel} lg:col-span-3`}>
            <div className={panelHeader}>
              <div>
                <h2 className={panelTitle}>Fila de trabalho prioritária</h2>
                <p className={panelDesc}>
                  Itens que pedem decisão humana para manter a vitrine confiável.
                </p>
              </div>
            </div>
            <ul className="divide-y divide-border">
              {workQueue.map((row) => {
                const pending = row.count > 0;
                return (
                  <li key={row.label}>
                    <Link
                      to={row.to}
                      className="group flex min-h-12 items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-secondary/45 sm:px-5"
                    >
                      <span className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                        {pending ? (
                          <span
                            aria-hidden
                            className={`size-2 shrink-0 rounded-full ${
                              row.tone === "urgent"
                                ? "bg-destructive ring-4 ring-destructive/15"
                                : "bg-[var(--sol-strong)] ring-4 ring-primary/15"
                            }`}
                          />
                        ) : (
                          <CheckCircle2
                            className="size-3.5 shrink-0 text-muted-foreground/50"
                            aria-hidden
                          />
                        )}
                        <span
                          className={`min-w-0 leading-snug sm:truncate ${pending ? "font-medium text-foreground" : "text-muted-foreground"}`}
                        >
                          {row.label}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span
                          className={
                            pending
                              ? row.tone === "urgent"
                                ? "inline-flex h-5 min-w-6 items-center justify-center rounded-md bg-destructive/12 px-1.5 text-xs font-semibold tabular-nums text-destructive ring-1 ring-inset ring-destructive/20"
                                : "inline-flex h-5 min-w-6 items-center justify-center rounded-md bg-[var(--sol-soft)] px-1.5 text-xs font-semibold tabular-nums text-[var(--sol-strong)] ring-1 ring-inset ring-primary/20"
                              : "min-w-6 text-right text-xs tabular-nums text-muted-foreground/70"
                          }
                        >
                          {row.count}
                        </span>
                        <ArrowRight
                          className="size-3.5 text-muted-foreground opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100"
                          aria-hidden
                        />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className={`${panel} lg:col-span-2`}>
            <div className={panelHeader}>
              <div>
                <h2 className={panelTitle}>Ações rápidas</h2>
                <p className={panelDesc}>Comece a operação sem precisar navegar por menus.</p>
              </div>
            </div>
            <div className="space-y-1 p-2.5">
              {(() => {
                const row =
                  "group flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[0.8125rem] font-medium text-foreground transition-colors hover:bg-secondary/65";
                const ico =
                  "grid size-8 shrink-0 place-items-center rounded-md bg-secondary text-muted-foreground ring-1 ring-inset ring-border/70 transition-colors group-hover:text-foreground";
                return (
                  <>
                    <Link to="/admin/captura" className={row}>
                      <span className={ico}>
                        <Inbox className="size-4" aria-hidden />
                      </span>
                      <span className="flex-1">
                        Capturar 1 ou vários links / textos promocionais
                      </span>
                      <ArrowRight
                        className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                        aria-hidden
                      />
                    </Link>
                    <button
                      type="button"
                      disabled={creatingManual}
                      onClick={() => void handleStartManual()}
                      className={`${row} disabled:opacity-50`}
                    >
                      <span className={ico}>
                        <FileEdit className="size-4" aria-hidden />
                      </span>
                      <span className="flex-1">Cadastrar produto ou oferta manualmente</span>
                      <ArrowRight
                        className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                        aria-hidden
                      />
                    </button>
                    <Link to="/admin/cupons" className={row}>
                      <span className={ico}>
                        <Ticket className="size-4" aria-hidden />
                      </span>
                      <span className="flex-1">Cadastrar ou conferir cupom editorial</span>
                      <ArrowRight
                        className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                        aria-hidden
                      />
                    </Link>
                    {nextReviewDraft ? (
                      <Link
                        to="/admin/ofertas/$id"
                        params={{ id: nextReviewDraft.id }}
                        className="group mt-1.5 flex min-h-12 w-full items-center gap-3 rounded-lg border border-primary/25 bg-[var(--sol-soft)] px-3 py-2 text-left text-[0.8125rem] font-semibold text-[var(--sol-strong)] transition-colors hover:border-primary/45"
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-card/80 text-[var(--sol-strong)] ring-1 ring-inset ring-primary/20">
                          <Clock className="size-4" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1 truncate">
                          Retomar rascunho: {nextReviewDraft.payload.name || "Sem título"}
                        </span>
                        <ArrowRight
                          className="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
                          aria-hidden
                        />
                      </Link>
                    ) : (
                      <Link to="/admin/distribuicao" className={row}>
                        <span className={ico}>
                          <Send className="size-4" aria-hidden />
                        </span>
                        <span className="flex-1">
                          Gerar textos de divulgação (WhatsApp / Telegram / Instagram)
                        </span>
                        <ArrowRight
                          className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                          aria-hidden
                        />
                      </Link>
                    )}
                  </>
                );
              })()}
            </div>
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className={panel}>
            <div className={panelHeader}>
              <h2 className={panelTitle}>Rascunhos recentes</h2>
              <Link to="/admin/ofertas" className={panelLink}>
                Ver todos →
              </Link>
            </div>
            {activeDrafts.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-muted-foreground">
                Nenhum rascunho pendente. Capture novos links na{" "}
                <Link
                  to="/admin/captura"
                  className="font-semibold text-foreground underline underline-offset-2"
                >
                  Central de captura
                </Link>{" "}
                para preparar a próxima leva de ofertas.
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {activeDrafts.slice(0, 5).map((draft) => {
                  const readiness = evaluateOfferReadiness(draft, { stores, categories });
                  return (
                    <li
                      key={draft.id}
                      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 transition-colors hover:bg-secondary/45 sm:flex-nowrap sm:px-5"
                    >
                      <div className="min-w-0 flex-1">
                        <Link
                          to="/admin/ofertas/$id"
                          params={{ id: draft.id }}
                          className="block truncate text-sm font-medium text-foreground transition-colors hover:text-primary"
                        >
                          {draft.payload.name || "Rascunho sem título"}
                        </Link>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                          <span className="truncate">
                            {storeMap.get(draft.payload.storeId)?.name || "Loja pendente"}
                          </span>
                          <span aria-hidden>·</span>
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                            <span className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-secondary sm:w-20">
                              <span
                                className={`block h-full rounded-full ${
                                  readiness.completenessPercent >= 90
                                    ? "bg-saving"
                                    : readiness.completenessPercent >= 40
                                      ? "bg-primary"
                                      : "bg-amber"
                                }`}
                                style={{ width: `${readiness.completenessPercent}%` }}
                              />
                            </span>
                            <span className="tabular-nums">{readiness.completenessPercent}%</span>{" "}
                            completo
                          </span>
                          <span aria-hidden>·</span>
                          <span className="whitespace-nowrap">
                            {readiness.blockers.length} pendência(s)
                          </span>
                        </div>
                      </div>
                      <DraftStatusBadge status={draft.status} />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className={`${panel} flex flex-col`}>
            <div className={panelHeader}>
              <h2 className={panelTitle}>Atenção no catálogo publicado</h2>
              <Link to="/admin/ofertas" className={panelLink}>
                Gerenciar catálogo →
              </Link>
            </div>
            {attentionOffers.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2.5 px-5 py-10 text-center text-xs text-muted-foreground">
                <span className="grid size-9 place-items-center rounded-lg bg-saving/10 text-saving">
                  <CheckCircle2 className="size-4" aria-hidden />
                </span>
                <p className="max-w-xs">
                  {publishedOffers.length === 0
                    ? "Nenhuma oferta publicada ainda neste ambiente."
                    : "Todas as ofertas publicadas estão dentro da validade e da janela de revisão."}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {attentionOffers.map(({ offer, diag, expiringSoon }) => (
                  <li key={offer.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {offer.payload.name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                        {expiringSoon ? (
                          <AlertTriangle
                            className="size-3.5 text-[var(--sol-strong)]"
                            aria-hidden
                          />
                        ) : null}
                        {storeMap.get(offer.payload.storeId)?.name || offer.payload.storeId} ·{" "}
                        <span className="tabular-nums">
                          {offer.payload.priceMode === "free"
                            ? "Gratuito"
                            : offer.payload.currentPrice !== null
                              ? formatBRL(offer.payload.currentPrice)
                              : "—"}
                        </span>
                        {" · "}vence {formatDateBR(offer.expiresAt)}
                      </p>
                    </div>
                    <VisibilityBadge state={diag.state} label={diag.label} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className={panel}>
          <div className={panelHeader}>
            <div>
              <h2 className={panelTitle}>Eficiência da operação (dados medidos)</h2>
              <p className={panelDesc}>
                Indicadores reais das capturas e extrações deste ambiente para orientar automações.
              </p>
            </div>
            <Link
              to="/admin/configuracoes"
              search={{ secao: "ia" }}
              className={`${panelLink} inline-flex items-center gap-1`}
            >
              <Sparkles className="size-3.5" aria-hidden />
              Configurações e IA ({operator.aiEnabled ? "ativa" : "desativada"})
            </Link>
          </div>
          <div className="grid grid-cols-2 divide-border sm:grid-cols-3 lg:grid-cols-5 [&>*]:border-b [&>*]:border-border lg:[&>*]:border-b-0 lg:divide-x">
            <Stat
              label="Sucesso de extração"
              value={
                metrics.extractionSuccessRate !== null ? `${metrics.extractionSuccessRate}%` : "—"
              }
              progress={metrics.extractionSuccessRate}
              hint={`${captures.length} captura(s) registrada(s)`}
            />
            <Stat
              label="Preenchimento automático"
              value={metrics.autoFillRatePercent !== null ? `${metrics.autoFillRatePercent}%` : "—"}
              progress={metrics.autoFillRatePercent}
              hint="média nos rascunhos"
            />
            <Stat
              label="Duplicidades resolvidas"
              value={String(metrics.duplicatesAvoidedCount)}
              hint="reaproveitadas ou descartadas"
            />
            <Stat
              label="Chamadas IA hoje"
              value={`${metrics.aiCallsToday}/${metrics.aiMaxCallsPerDay}`}
              progress={
                metrics.aiMaxCallsPerDay > 0
                  ? Math.round((metrics.aiCallsToday / metrics.aiMaxCallsPerDay) * 100)
                  : 0
              }
              hint={`Reservado: US$ ${metrics.aiReservedCostUsdToday.toFixed(4)} / US$ ${metrics.aiDailyBudgetUsd.toFixed(2)}`}
            />
            <Stat
              label="Custo estimado por oferta válida publicada hoje"
              className="col-span-2 sm:col-span-1"
              muted={metrics.estimatedCostPerValidOfferBrl === null}
              value={
                metrics.estimatedCostPerValidOfferBrl === null
                  ? "Ainda não calculado"
                  : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                      metrics.estimatedCostPerValidOfferBrl,
                    )
              }
              hint={`${metrics.observedEditingMinutesToday} min registrados no editor/revisão.`}
            />
          </div>
          <p className="border-t border-border px-5 py-3 text-[0.6875rem] text-muted-foreground">
            Custo por oferta exige custos informados e ofertas vigentes publicadas no período; não
            inclui trabalho fora do app. Configure em{" "}
            <Link
              to="/admin/configuracoes"
              search={{ secao: "custos" }}
              className="font-semibold text-foreground underline-offset-2 hover:underline"
            >
              Configurações → Custos e telemetria
            </Link>
            .
          </p>
        </section>
      </div>
    </AdminShell>
  );
}
