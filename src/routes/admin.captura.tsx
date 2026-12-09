/**
 * CENTRAL DE CAPTURA DE OPORTUNIDADES (`/admin/captura`)
 * ---------------------------------------------------------------------------
 * Separa pesquisar de cadastrar: a Graziela cola 1 link, vários links ou textos
 * promocionais (WhatsApp, Telegram, newsletter), o motor extrai o que consegue
 * de forma gratuita e determinística e organiza tudo na fila persistente.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Box,
  Copy,
  FileEdit,
  Inbox,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";

import { CaptureStatusBadge } from "@/components/admin/admin-badges";
import { useAdminOutlet } from "@/components/admin/admin-context";
import { AdminShell } from "@/components/admin/admin-shell";
import { ManualDraftDialog } from "@/components/admin/manual-draft-dialog";
import { ProductReusePicker } from "@/components/admin/product-reuse-picker";
import { parseCaptureInput } from "@/domain/extraction/text-parser";
import type { CaptureItemRecord } from "@/domain/admin/types";
import { buildCaptureBookmarkletHref, decodeBrowserClipHash } from "@/lib/admin-bookmarklet";
import {
  captureOpportunities,
  createManualDraft,
  discardCaptureItem,
  promoteCaptureToDraft,
  reprocessCaptureItem,
} from "@/services/admin-service";
import { formatBRL } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/captura")({
  component: AdminCapturePage,
});

type QueueFilter = "pending" | "ready" | "attention" | "duplicate" | "promoted" | "all";

function compactPastedProductHtml(rawHtml: string): string {
  // Preserva <script type="application/ld+json"> e remove scripts/styles/svgs pesados antes de enviar
  const ldJsonBlocks: string[] = [];
  const withPlaceholders = rawHtml.replace(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,
    (block) => {
      const idx = ldJsonBlocks.push(block) - 1;
      return `<!--LDJSON_${idx}-->`;
    },
  );
  let cleaned = withPlaceholders
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, " ")
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--(?!LDJSON_\d+-->)[\s\S]*?-->/g, " ")
    .replace(/\sstyle=(?:"[^"]*"|'[^']*')/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  cleaned = cleaned.replace(/<!--LDJSON_(\d+)-->/g, (_, idx) => ldJsonBlocks[Number(idx)] ?? "");
  return cleaned.slice(0, 450_000);
}

function AdminCapturePage() {
  const { snapshot, refresh, onSwitchLocalPersona, switchingPersona } = useAdminOutlet();
  const navigate = useNavigate();

  const [rawInput, setRawInput] = useState("");
  const [pastedHtml, setPastedHtml] = useState<string | null>(null);
  const [useAi, setUseAi] = useState(
    () =>
      snapshot.operator.aiEnabled &&
      snapshot.operator.aiTier !== "paid" &&
      snapshot.workspaceSettings.capture.preferAiOnCapture,
  );
  const [submitting, setSubmitting] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [filter, setFilter] = useState<QueueFilter>(
    () => snapshot.workspaceSettings.capture.defaultQueueFilter,
  );
  const [manualOpen, setManualOpen] = useState(false);
  const [reuseOpen, setReuseOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; message: string } | null>(null);
  const [bookmarkletCopied, setBookmarkletCopied] = useState(false);
  const bookmarkletLinkRef = useRef<HTMLAnchorElement>(null);
  const clipImportedRef = useRef(false);

  const originForBookmarklet =
    typeof window !== "undefined" ? window.location.origin : "http://127.0.0.1:8080";
  const bookmarkletHref = useMemo(
    () => buildCaptureBookmarkletHref(originForBookmarklet),
    [originForBookmarklet],
  );

  // Define o href do bookmarklet via ref DOM para manter compatibilidade estrita com ESLint
  useEffect(() => {
    if (bookmarkletLinkRef.current) {
      bookmarkletLinkRef.current.setAttribute("href", bookmarkletHref);
    }
  }, [bookmarkletHref]);

  // Auto-importa capturas enviadas pelo Bookmarklet 1-clique (#clip=...)
  useEffect(() => {
    if (clipImportedRef.current || typeof window === "undefined") return;
    const decoded = decodeBrowserClipHash(window.location.hash);
    if (!decoded) return;

    clipImportedRef.current = true;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);

    const runImport = async () => {
      setSubmitting(true);
      setFeedback(null);
      try {
        const res = await captureOpportunities({
          data: {
            rawInput: decoded.url || decoded.clip.name || "Oportunidade capturada",
            browserClip: decoded.clip,
            useAi: snapshot.operator.aiEnabled && snapshot.operator.aiTier !== "paid",
            requestId: `clip-${Date.now()}`,
          },
        });
        if (res.kind !== "ok") {
          setFeedback({ kind: "error", message: res.message });
          return;
        }
        await refresh();
        setFeedback({
          kind: "ok",
          message: "Oportunidade capturada da aba aberta com título, preço e imagens do parceiro!",
        });
      } catch (err) {
        setFeedback({
          kind: "error",
          message: err instanceof Error ? err.message : "Erro ao importar captura do navegador.",
        });
      } finally {
        setSubmitting(false);
      }
    };
    void runImport();
  }, [refresh, snapshot.operator.aiEnabled, snapshot.operator.aiTier]);

  const previewSeeds = useMemo(() => parseCaptureInput(rawInput, 20), [rawInput]);

  const filteredQueue = useMemo(() => {
    return snapshot.captures.filter((item) => {
      if (filter === "all") return item.status !== "discarded";
      if (filter === "pending") {
        return [
          "queued",
          "processing",
          "ready_for_review",
          "partial",
          "duplicate_detected",
          "failed",
        ].includes(item.status);
      }
      if (filter === "ready") return item.status === "ready_for_review";
      if (filter === "attention") return item.status === "partial" || item.status === "failed";
      if (filter === "duplicate") return item.status === "duplicate_detected";
      if (filter === "promoted") return item.status === "promoted";
      return true;
    });
  }, [snapshot.captures, filter]);

  const manualRequestIds = useRef(new Map<string, string>());
  const captureAttempt = useRef<{ fingerprint: string; requestId: string } | null>(null);

  async function handleCaptureSubmit(event: React.FormEvent) {
    event.preventDefault();
    const pastedSeedCount = pastedHtml ? (rawInput.trim() ? 1 : 0) : previewSeeds.length;
    if (!rawInput.trim() || submitting) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const captureInput = {
        rawInput: pastedHtml ? rawInput.slice(0, 24_000) : rawInput,
        pastedHtml: pastedHtml ?? undefined,
        useAi: useAi && snapshot.operator.aiEnabled,
      };
      const fingerprint = `${captureInput.rawInput}\u0000${captureInput.pastedHtml ?? ""}\u0000${captureInput.useAi}`;
      const requestId =
        captureAttempt.current?.fingerprint === fingerprint
          ? captureAttempt.current.requestId
          : `cap-${crypto.randomUUID()}`;
      captureAttempt.current = { fingerprint, requestId };
      const res = await captureOpportunities({
        data: {
          ...captureInput,
          requestId,
        },
      });
      if (res.kind !== "ok") {
        setFeedback({ kind: "error", message: res.message });
        return;
      }
      await refresh();
      captureAttempt.current = null;
      setRawInput("");
      setPastedHtml(null);
      setFeedback({
        kind: "ok",
        message:
          pastedSeedCount === 1 && pastedHtml
            ? "Página colada processada localmente com imagens e metadados na fila abaixo."
            : `${res.data.items.length} oportunidade(s) processada(s) e adicionada(s) à fila abaixo.`,
      });
    } catch (err) {
      setFeedback({
        kind: "error",
        message: err instanceof Error ? err.message : "Erro ao processar oportunidades.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOpenInEditor(item: CaptureItemRecord, linkProductId?: string | null) {
    setBusyItemId(item.id);
    setFeedback(null);
    try {
      const res = await promoteCaptureToDraft({
        data: { captureId: item.id, linkCatalogProductId: linkProductId ?? null },
      });
      if (res.kind !== "ok") {
        setFeedback({ kind: "error", message: res.message });
        return;
      }
      await refresh();
      await navigate({ to: "/admin/ofertas/$id", params: { id: res.data.id } });
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleReprocess(captureId: string) {
    setBusyItemId(captureId);
    setFeedback(null);
    try {
      const res = await reprocessCaptureItem({
        data: { captureId, useAi: useAi && snapshot.operator.aiEnabled },
      });
      if (res.kind !== "ok") {
        setFeedback({ kind: "error", message: res.message });
        return;
      }
      await refresh();
      setFeedback({
        kind: "ok",
        message: `Oportunidade reprocessada (tentativa #${res.data.attempts}).`,
      });
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleDiscard(captureId: string) {
    setBusyItemId(captureId);
    try {
      const res = await discardCaptureItem({ data: { captureId } });
      if (res.kind === "ok") {
        await refresh();
      }
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleCreateManual(catalogProductId?: string) {
    if (!catalogProductId) {
      setFeedback(null);
      setManualOpen(true);
      return;
    }

    setSubmitting(true);
    const key = catalogProductId;
    const requestId = manualRequestIds.current.get(key) ?? crypto.randomUUID();
    manualRequestIds.current.set(key, requestId);
    try {
      const res = await createManualDraft({
        data: { requestId, catalogProductId: catalogProductId ?? null },
      });
      if (res.kind === "ok") {
        await refresh();
        await navigate({ to: "/admin/ofertas/$id", params: { id: res.data.id } });
        manualRequestIds.current.delete(key);
      } else {
        manualRequestIds.current.delete(key);
        setFeedback({ kind: "error", message: res.message });
      }
    } catch {
      setFeedback({
        kind: "error",
        message:
          "Não foi possível abrir o rascunho. Tente novamente para retomar a mesma tentativa.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AdminShell
      operator={snapshot.operator}
      metrics={snapshot.metrics}
      onSwitchLocalPersona={onSwitchLocalPersona}
      switchingPersona={switchingPersona}
      title="Central de captura"
      subtitle="Cole 1 link, vários links ou textos promocionais do WhatsApp/Telegram. O sistema extrai, detecta duplicidades e prepara para revisão."
      actions={
        <>
          <button
            type="button"
            onClick={() => setReuseOpen(true)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary/70"
          >
            <Box className="size-4" aria-hidden />
            Reaproveitar produto
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleCreateManual()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary/70 disabled:opacity-50"
          >
            <Plus className="size-4" aria-hidden />
            Cadastro manual
          </button>
        </>
      }
    >
      <div className="space-y-6">
        {/* Caixa de entrada de oportunidades */}
        <form
          onSubmit={(e) => void handleCaptureSubmit(e)}
          className="rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="capture-inbox-textarea"
              className="flex items-center gap-2 text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground"
            >
              <Inbox className="size-4 text-[var(--sol-strong)]" aria-hidden />
              Caixa de entrada de oportunidades
            </label>
            <span className="text-xs font-semibold text-muted-foreground">
              Até 20 itens por lote · extração determinística gratuita primeiro
            </span>
          </div>

          <p className="mt-1 text-xs text-muted-foreground">
            Aceita URLs HTTPS (uma por linha) ou mensagens copiadas de grupos, newsletters e páginas
            (com preço, cupom e link).
          </p>

          <textarea
            id="capture-inbox-textarea"
            rows={5}
            value={rawInput}
            onChange={(e) => {
              setRawInput(e.target.value);
              if (!e.target.value.trim()) setPastedHtml(null);
            }}
            onPaste={(e) => {
              const html = e.clipboardData?.getData("text/html") ?? "";
              if (
                html &&
                html.length <= 3_000_000 &&
                /<img|R\$|price|andes-money|productTitle|ui-pdp/i.test(html)
              ) {
                const compacted = compactPastedProductHtml(html);
                if (compacted.length > 30) setPastedHtml(compacted);
              }
            }}
            placeholder={
              "https://www.amazon.com.br/dp/B09XS7JWHH\nhttps://store.steampowered.com/app/...\n\nou copie e cole (Ctrl+A, Ctrl+C, Ctrl+V) da página do Mercado Livre / loja — ou cole mensagens de WhatsApp:\nFone JBL Tune 520BT — De R$ 299,90 por R$ 179,90 com cupom SOM20 https://..."
            }
            className="mt-3 w-full rounded-lg border border-input bg-background px-4 py-3 font-mono text-xs leading-relaxed text-foreground placeholder:font-sans placeholder:text-muted-foreground/75"
          />

          {pastedHtml ? (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-saving/30 bg-saving/10 px-3 py-2 text-xs text-saving">
              <span className="font-semibold">
                HTML copiado da página detectado ({Math.round(pastedHtml.length / 1024)} KB) —
                imagens e preços serão extraídos localmente sem depender do servidor da loja.
              </span>
              <button
                type="button"
                onClick={() => setPastedHtml(null)}
                className="font-semibold underline"
              >
                Remover HTML
              </button>
            </div>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="font-semibold text-foreground tabular-nums">
                {pastedHtml && rawInput.trim()
                  ? "1 página copiada pronta para extração local"
                  : previewSeeds.length === 0
                    ? "Aguardando links ou texto"
                    : `${previewSeeds.length} oportunidade(s) detectada(s)`}
              </span>

              <label
                className={cn(
                  "inline-flex items-center gap-1.5 font-semibold",
                  snapshot.operator.aiEnabled
                    ? "cursor-pointer text-foreground"
                    : "cursor-not-allowed text-muted-foreground",
                )}
              >
                <input
                  type="checkbox"
                  disabled={!snapshot.operator.aiEnabled}
                  checked={useAi && snapshot.operator.aiEnabled}
                  onChange={(e) => setUseAi(e.target.checked)}
                  className="size-4 accent-[var(--sol)]"
                />
                <Sparkles className="size-3.5 text-accent" aria-hidden />
                {snapshot.operator.aiEnabled
                  ? `Complementar com IA · ${snapshot.operator.aiProviderLabel} (${snapshot.operator.aiModel})`
                  : "IA opcional desativada (configure Gemini/Groq/Ollama gratuito em Configurações)"}
              </label>
            </div>

            <button
              type="submit"
              disabled={(pastedHtml ? !rawInput.trim() : previewSeeds.length === 0) || submitting}
              className="inline-flex min-h-11 sm:min-h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  Processando fila…
                </>
              ) : pastedHtml && rawInput.trim() ? (
                "Processar página copiada"
              ) : (
                <>
                  Processar{" "}
                  {previewSeeds.length > 0
                    ? `${previewSeeds.length} ${previewSeeds.length === 1 ? "oportunidade" : "oportunidades"}`
                    : "oportunidades"}
                </>
              )}
            </button>
          </div>

          {feedback ? (
            <p
              role={feedback.kind === "error" ? "alert" : "status"}
              className={cn(
                "mt-3 rounded-lg px-3.5 py-2.5 text-xs font-semibold",
                feedback.kind === "error"
                  ? "bg-destructive/10 text-destructive"
                  : "bg-saving/10 text-saving",
              )}
            >
              {feedback.message}
            </p>
          ) : null}
        </form>

        {/* Captura 1 clique para lojas com proteção de login/anti-bot (Mercado Livre, Shopee, etc.) */}
        <section
          aria-label="Captura rápida 1 clique no navegador"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-3.5 shadow-sm"
        >
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground">
              <Bookmark className="size-3.5 text-[var(--sol-strong)]" aria-hidden />
              Captura 1 clique (funciona no Mercado Livre, Amazon, KaBuM!, Shopee e qualquer loja)
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Arraste o botão laranja para sua barra de favoritos. Quando encontrar uma oferta no
              navegador, clique nele para enviar título, preço e todas as fotos direto para cá — ou
              dê{" "}
              <kbd className="rounded border border-border bg-secondary px-1 font-mono text-[0.6875rem]">
                Ctrl+A
              </kbd>{" "}
              e{" "}
              <kbd className="rounded border border-border bg-secondary px-1 font-mono text-[0.6875rem]">
                Ctrl+C
              </kbd>{" "}
              na página e cole na caixa acima.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              ref={bookmarkletLinkRef}
              href="#capturar-bookmarklet"
              onClick={(e) => {
                e.preventDefault();
                setFeedback({
                  kind: "ok",
                  message:
                    "Arraste o botão 'Capturar no pescaoferta.com' para a barra de favoritos do seu navegador (ou use 'Copiar código do favorito').",
                });
              }}
              className="inline-flex min-h-9 cursor-grab items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95"
            >
              <Bookmark className="size-3.5" aria-hidden />
              Capturar no pescaoferta.com
            </a>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(bookmarkletHref);
                  setBookmarkletCopied(true);
                  setTimeout(() => setBookmarkletCopied(false), 3000);
                } catch {
                  setFeedback({
                    kind: "error",
                    message: "Não foi possível copiar para a área de transferência.",
                  });
                }
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
            >
              <Copy className="size-3.5" aria-hidden />
              {bookmarkletCopied ? "Copiado!" : "Copiar código"}
            </button>
          </div>
        </section>

        {/* Fila persistente de processamento */}
        <section className="rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3.5">
            <div>
              <h2 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
                Fila de processamento
              </h2>
              <p className="text-xs text-muted-foreground">
                Resultados parciais e falhas ficam salvos — você sempre pode abrir e continuar
                manualmente.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "pending", label: `Pendentes (${snapshot.metrics.pendingCaptureCount})` },
                  { id: "ready", label: "Prontas" },
                  {
                    id: "attention",
                    label: `Incompletas (${snapshot.metrics.incompleteCaptureCount})`,
                  },
                  {
                    id: "duplicate",
                    label: `Duplicidades (${snapshot.metrics.duplicateCaptureCount})`,
                  },
                  { id: "promoted", label: "Em rascunho" },
                  { id: "all", label: "Todas" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
                    filter === tab.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-foreground hover:bg-secondary/80",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredQueue.length === 0 ? (
            <div className="mt-5 rounded-lg border border-dashed border-border bg-background px-6 py-10 text-center">
              <p className="text-sm font-semibold text-foreground">
                Nenhuma oportunidade neste filtro
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Cole um ou mais links acima para iniciar a extração automática gratuita, ou clique
                em &ldquo;Cadastro manual&rdquo;.
              </p>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {filteredQueue.map((item) => {
                const isBusy = busyItemId === item.id;
                const price = item.extractedPayload.currentPrice;
                const origPrice = item.extractedPayload.originalPrice;
                const firstDup = item.duplicateMatches[0] ?? null;

                return (
                  <li key={item.id} className="py-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        {item.extractedPayload.imageUrl ? (
                          <img
                            src={item.extractedPayload.imageUrl}
                            alt=""
                            className="size-14 shrink-0 rounded-lg border border-border bg-secondary object-cover"
                          />
                        ) : (
                          <div className="grid size-14 shrink-0 place-items-center rounded-lg border border-border bg-secondary text-muted-foreground">
                            <Box className="size-5" aria-hidden />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
                              {item.titleHint}
                            </h3>
                            <CaptureStatusBadge status={item.status} />
                            {item.fieldConflicts.length > 0 ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-destructive/12 px-2 py-0.5 text-[0.6875rem] font-semibold text-destructive">
                                <AlertTriangle className="size-3" aria-hidden />
                                {item.fieldConflicts.length} divergência(s)
                              </span>
                            ) : null}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            <span>{item.detectedStoreName || "Loja a definir"}</span>
                            {item.extractedPayload.priceMode === "free" ? (
                              <span className="font-semibold text-saving">Gratuito</span>
                            ) : typeof price === "number" && price > 0 ? (
                              <span className="font-semibold tabular-nums text-foreground">
                                {formatBRL(price)}
                                {typeof origPrice === "number" && origPrice > price ? (
                                  <span className="ml-1 font-normal text-muted-foreground line-through">
                                    {formatBRL(origPrice)}
                                  </span>
                                ) : null}
                              </span>
                            ) : (
                              <span className="text-[var(--sol-strong)]">Preço pendente</span>
                            )}
                            {item.extractedPayload.couponCodeHint ? (
                              <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[0.7rem] font-semibold text-foreground">
                                Cupom: {item.extractedPayload.couponCodeHint}
                              </span>
                            ) : null}
                            {item.extractionMethod ? (
                              <span>Método: {item.extractionMethod}</span>
                            ) : null}
                          </div>

                          {item.canonicalUrl ? (
                            <p className="mt-1 truncate font-mono text-[0.7rem] text-muted-foreground">
                              {item.canonicalUrl}
                            </p>
                          ) : null}

                          {(() => {
                            const extractedImages = [
                              ...(item.extractedPayload.imageUrl
                                ? [item.extractedPayload.imageUrl]
                                : []),
                              ...(item.extractedPayload.gallery ?? []),
                            ].filter((u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx);
                            if (extractedImages.length === 0) return null;
                            return (
                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                {extractedImages.slice(0, 5).map((imgUrl, idx) => (
                                  <img
                                    key={`${item.id}-img-${idx}`}
                                    src={imgUrl}
                                    alt={`Imagem ${idx + 1} do parceiro`}
                                    loading="lazy"
                                    className="size-9 rounded-lg border border-border bg-secondary object-cover"
                                  />
                                ))}
                                <span className="text-[0.7rem] font-semibold text-muted-foreground">
                                  {extractedImages.length}{" "}
                                  {extractedImages.length === 1
                                    ? "imagem do parceiro capturada"
                                    : "imagens do parceiro capturadas"}
                                </span>
                              </div>
                            );
                          })()}

                          {item.errorMessage ? (
                            <p className="mt-1.5 rounded-lg bg-destructive/8 px-2.5 py-1.5 text-xs font-medium text-destructive">
                              {item.errorMessage}
                            </p>
                          ) : null}

                          {firstDup ? (
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber/40 bg-amber/10 px-3 py-2 text-xs">
                              <span className="flex min-w-0 items-start gap-1.5 font-semibold text-foreground">
                                <Copy
                                  className="mt-0.5 size-3.5 shrink-0 text-[var(--sol-strong)]"
                                  aria-hidden
                                />
                                <span className="min-w-0">
                                  {firstDup.reasonLabel}: <strong>{firstDup.title}</strong>
                                </span>
                              </span>
                              {firstDup.entityKind === "draft" ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void navigate({
                                      to: "/admin/ofertas/$id",
                                      params: { id: firstDup.id },
                                    })
                                  }
                                  className="font-semibold text-primary underline"
                                >
                                  Abrir rascunho existente
                                </button>
                              ) : firstDup.entityKind === "product" ? (
                                <button
                                  type="button"
                                  onClick={() => void handleOpenInEditor(item, firstDup.id)}
                                  className="font-semibold text-primary underline"
                                >
                                  Vincular produto base
                                </button>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      {/* Ações contextuais */}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleOpenInEditor(item)}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:opacity-95 disabled:opacity-50"
                        >
                          {item.status === "failed" ? (
                            <>
                              <FileEdit className="size-3.5" aria-hidden />
                              Continuar manualmente
                            </>
                          ) : (
                            <>
                              {item.draftId ? "Abrir rascunho" : "Revisar no editor"}
                              <ArrowRight className="size-3.5" aria-hidden />
                            </>
                          )}
                        </button>

                        {item.normalizedUrl && item.status !== "promoted" ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleReprocess(item.id)}
                            aria-label="Reprocessar extração"
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary/70 disabled:opacity-50"
                          >
                            <RefreshCw
                              className={cn("size-3.5", isBusy && "animate-spin")}
                              aria-hidden
                            />
                            Reprocessar
                          </button>
                        ) : null}

                        {item.status !== "promoted" ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDiscard(item.id)}
                            aria-label="Descartar oportunidade"
                            className="grid size-9 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:border-destructive hover:text-destructive disabled:opacity-50"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {manualOpen ? <ManualDraftDialog open onOpenChange={setManualOpen} /> : null}
      <ProductReusePicker
        open={reuseOpen}
        onClose={() => setReuseOpen(false)}
        products={snapshot.canonicalProducts}
        selectedProductId={null}
        onSelect={(product) => void handleCreateManual(product.id)}
      />
    </AdminShell>
  );
}
