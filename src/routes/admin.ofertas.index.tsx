/**
 * GESTÃO DE OFERTAS E RASCUNHOS (`/admin/ofertas`)
 * ---------------------------------------------------------------------------
 * - Separa "Rascunhos em preparo" de "Ofertas publicadas e histórico".
 * - Separa claramente "Status no banco" de "Visível na vitrine".
 * - Permite atualização rápida de preço (abre rascunho seguro sem alterar o público antes da revisão).
 * - Ações em lote limitadas a Pausar/Arquivar com seleção e confirmação explícita.
 */

import { useMemo, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Archive, Check, Edit3, PauseCircle, Plus, Search, Send } from "lucide-react";

import { ManualDraftDialog } from "@/components/admin/manual-draft-dialog";
import { DraftStatusBadge, VisibilityBadge } from "@/components/admin/admin-badges";
import { useAdminOutlet } from "@/components/admin/admin-context";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  diagnosePublicVisibility,
  evaluateOfferReadiness,
  formatPublicStatusLabel,
} from "@/domain/admin/offer-validation";
import {
  openEditDraftForPublishedOffer,
  pauseOrArchiveOffers,
  quickUpdateOfferPrice,
} from "@/services/admin-service";
import { formatBRL, formatDateBR } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/ofertas/")({
  component: AdminOffersListPage,
});

function AdminOffersListPage() {
  const { snapshot, refresh, onSwitchLocalPersona, switchingPersona } = useAdminOutlet();
  const navigate = useNavigate();

  const [tab, setTab] = useState<"drafts" | "published">("drafts");
  const [search, setSearch] = useState("");
  const [storeFilter, setStoreFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [quickPriceId, setQuickPriceId] = useState<string | null>(null);
  const [quickPriceValue, setQuickPriceValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; message: string } | null>(null);

  const storeMap = useMemo(() => new Map(snapshot.stores.map((s) => [s.id, s])), [snapshot.stores]);
  const catMap = useMemo(
    () => new Map(snapshot.categories.map((c) => [c.id, c])),
    [snapshot.categories],
  );

  const activeDrafts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.drafts.filter((d) => {
      if (d.status === "archived" || d.status === "published") return false;
      if (storeFilter && d.payload.storeId !== storeFilter) return false;
      if (typeFilter && d.payload.productType !== typeFilter) return false;
      if (
        q &&
        !d.payload.name.toLowerCase().includes(q) &&
        !d.payload.slug.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [snapshot.drafts, search, storeFilter, typeFilter]);

  const filteredPublished = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.publishedOffers.filter((o) => {
      if (storeFilter && o.payload.storeId !== storeFilter) return false;
      if (typeFilter && o.payload.productType !== typeFilter) return false;
      if (q && !o.payload.name.toLowerCase().includes(q) && !o.slug.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [snapshot.publishedOffers, search, storeFilter, typeFilter]);

  const [manualOpen, setManualOpen] = useState(false);

  function handleNewManual() {
    setManualOpen(true);
  }

  async function handleEditPublished(publicOfferId: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await openEditDraftForPublishedOffer({ data: { publicOfferId } });
      if (res.kind !== "ok") {
        setFeedback({ kind: "error", message: res.message });
        return;
      }
      await refresh();
      await navigate({ to: "/admin/ofertas/$id", params: { id: res.data.id } });
    } finally {
      setBusy(false);
    }
  }

  async function handleBatchStatus(archive: boolean) {
    if (selectedIds.length === 0) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await pauseOrArchiveOffers({
        data: {
          offerIds: selectedIds,
          archive,
          reason: archive ? "Arquivamento em lote no painel" : "Pausa em lote no painel",
        },
      });
      if (res.kind !== "ok") {
        setFeedback({ kind: "error", message: res.message });
        return;
      }
      setSelectedIds([]);
      await refresh(true);
      setFeedback({
        kind: "ok",
        message: `${res.data.updatedIds.length} oferta(s) ${archive ? "arquivada(s)" : "pausada(s)"} com sucesso.`,
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleQuickPriceSave(publicOfferId: string) {
    const numeric = Number(quickPriceValue);
    if (!Number.isFinite(numeric) || numeric < 0) {
      setFeedback({ kind: "error", message: "Informe um preço numérico válido." });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await quickUpdateOfferPrice({
        data: { publicOfferId, newPrice: numeric },
      });
      if (res.kind !== "ok") {
        setFeedback({ kind: "error", message: res.message });
        return;
      }
      setQuickPriceId(null);
      setQuickPriceValue("");
      await refresh();
      setFeedback({
        kind: "ok",
        message:
          "Novo preço salvo em rascunho de revisão (a oferta pública continua preservada até conferência).",
      });
    } finally {
      setBusy(false);
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  return (
    <AdminShell
      operator={snapshot.operator}
      metrics={snapshot.metrics}
      onSwitchLocalPersona={onSwitchLocalPersona}
      switchingPersona={switchingPersona}
      title="Ofertas e rascunhos"
      subtitle="Gerencie rascunhos privados, revise pendências e mantenha ofertas publicadas atualizadas."
      actions={
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleNewManual()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95 disabled:opacity-50"
          >
            <Plus className="size-4" aria-hidden />
            Nova oferta manual
          </button>
        </>
      }
    >
      {manualOpen ? <ManualDraftDialog open onOpenChange={setManualOpen} /> : null}
      <div className="space-y-5">
        {/* Abas + Filtros */}
        <div className="rounded-lg border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg bg-secondary p-1">
              <button
                type="button"
                onClick={() => setTab("drafts")}
                className={cn(
                  "rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors",
                  tab === "drafts"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Rascunhos ({activeDrafts.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("published")}
                className={cn(
                  "rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors",
                  tab === "published"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Catálogo publicado ({filteredPublished.length})
              </button>
            </div>

            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
              <div className="relative col-span-2 sm:w-56">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por nome ou slug…"
                  className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-xs text-foreground"
                />
              </div>

              <select
                aria-label="Filtrar por loja"
                value={storeFilter}
                onChange={(e) => setStoreFilter(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs text-foreground sm:w-auto"
              >
                <option value="">Todas as lojas</option>
                {snapshot.stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrar por tipo de produto"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs text-foreground sm:w-auto"
              >
                <option value="">Todos os tipos</option>
                <option value="physical">Físico</option>
                <option value="digital">Digital</option>
                <option value="subscription">Assinatura</option>
                <option value="free">Gratuito</option>
              </select>
            </div>
          </div>

          {feedback ? (
            <p
              role={feedback.kind === "error" ? "alert" : "status"}
              className={cn(
                "mt-3 rounded-lg px-3.5 py-2 text-xs font-semibold",
                feedback.kind === "error"
                  ? "bg-destructive/10 text-destructive"
                  : "bg-saving/10 text-saving",
              )}
            >
              {feedback.message}
            </p>
          ) : null}
        </div>

        {/* Barra de ação em lote controlada (somente pausar/arquivar, owner only) */}
        {tab === "published" && selectedIds.length > 0 && snapshot.operator.canPublish ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-[var(--sol-soft)] px-4 py-3 text-xs">
            <span className="font-semibold text-foreground">
              {selectedIds.length} oferta(s) selecionada(s)
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleBatchStatus(false)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 font-semibold text-foreground hover:bg-secondary/70"
              >
                <PauseCircle className="size-3.5" aria-hidden />
                Pausar selecionadas
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleBatchStatus(true)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-destructive px-3 font-semibold text-white"
              >
                <Archive className="size-3.5" aria-hidden />
                Arquivar selecionadas
              </button>
            </div>
          </div>
        ) : null}

        {/* Conteúdo da aba Rascunhos */}
        {tab === "drafts" ? (
          <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            {activeDrafts.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-foreground">Nenhum rascunho ativo</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Capture oportunidades em{" "}
                  <Link to="/admin/captura" className="font-semibold text-primary underline">
                    Central de captura
                  </Link>{" "}
                  ou crie uma oferta manual.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {activeDrafts.map((draft) => {
                  const readiness = evaluateOfferReadiness(draft, {
                    stores: snapshot.stores,
                    categories: snapshot.categories,
                  });
                  const store = storeMap.get(draft.payload.storeId);
                  return (
                    <li
                      key={draft.id}
                      className="flex flex-col gap-3 px-4 py-4 sm:px-5 md:flex-row md:items-center md:justify-between"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        {draft.payload.imageUrl ? (
                          <img
                            src={draft.payload.imageUrl}
                            alt=""
                            className="size-12 shrink-0 rounded-lg border border-border object-cover"
                          />
                        ) : (
                          <div className="size-12 shrink-0 rounded-lg border border-border bg-secondary" />
                        )}
                        <div className="min-w-0">
                          <Link
                            to="/admin/ofertas/$id"
                            params={{ id: draft.id }}
                            className="block truncate text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground hover:text-primary"
                          >
                            {draft.payload.name || "Rascunho sem nome"}
                          </Link>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {store?.name || "Loja pendente"} ·{" "}
                            {draft.payload.priceMode === "free"
                              ? "Gratuito"
                              : draft.payload.currentPrice !== null
                                ? formatBRL(draft.payload.currentPrice)
                                : "Preço pendente"}{" "}
                            · v{draft.version} · {readiness.completenessPercent}% completo
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <DraftStatusBadge status={draft.status} />
                        {readiness.blockers.length > 0 ? (
                          <span className="text-xs font-semibold text-[var(--sol-strong)]">
                            {readiness.blockers.length} pendência(s)
                          </span>
                        ) : null}
                        <Link
                          to="/admin/ofertas/$id"
                          params={{ id: draft.id }}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground"
                        >
                          <Edit3 className="size-3.5" aria-hidden />
                          Abrir editor
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ) : (
          /* Conteúdo da aba Catálogo Publicado */
          <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            {filteredPublished.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-foreground">
                  Nenhuma oferta publicada ainda neste ambiente
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Complete um rascunho, confirme a conferência comercial e publique para vê-lo aqui.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {filteredPublished.map((offer) => {
                  const store = storeMap.get(offer.payload.storeId);
                  const cat = catMap.get(offer.payload.categoryId);
                  const diag = diagnosePublicVisibility(offer, {
                    storeActive: store?.active,
                    categoryActive: cat?.active,
                  });
                  const checked = selectedIds.includes(offer.id);

                  return (
                    <li
                      key={offer.id}
                      className="flex flex-col gap-3 px-4 py-4 sm:px-5 md:flex-row md:items-center md:justify-between"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        {snapshot.operator.canPublish ? (
                          <input
                            type="checkbox"
                            aria-label={`Selecionar ${offer.payload.name}`}
                            checked={checked}
                            onChange={() => toggleSelect(offer.id)}
                            className="size-4 accent-[var(--sol)]"
                          />
                        ) : null}
                        <img
                          src={offer.payload.imageUrl || "/favicon.png"}
                          alt=""
                          className="size-12 shrink-0 rounded-lg border border-border object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
                            {offer.payload.name}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {store?.name || offer.payload.storeId} ·{" "}
                            <span className="font-semibold text-foreground">
                              Banco: {formatPublicStatusLabel(offer.status)}
                            </span>{" "}
                            · vence {formatDateBR(offer.expiresAt)} · v{offer.publicVersion}
                          </p>
                          {!diag.visibleOnSite ? (
                            <p className="mt-0.5 text-[0.7rem] font-semibold text-destructive">
                              Motivo invisibilidade: {diag.reason}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {/* Edição rápida de preço inline */}
                        {quickPriceId === offer.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              aria-label="Novo preço em reais"
                              value={quickPriceValue}
                              onChange={(e) => setQuickPriceValue(e.target.value)}
                              className="h-9 w-24 rounded-lg border border-input bg-background px-2 text-xs font-semibold tabular-nums"
                            />
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleQuickPriceSave(offer.id)}
                              className="grid size-9 place-items-center rounded-lg bg-saving text-white"
                              aria-label="Salvar novo preço em rascunho"
                            >
                              <Check className="size-4" aria-hidden />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setQuickPriceId(offer.id);
                              setQuickPriceValue(
                                offer.payload.currentPrice !== null
                                  ? String(offer.payload.currentPrice)
                                  : "",
                              );
                            }}
                            title="Atualização rápida de preço (gera rascunho para revisão)"
                            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-semibold tabular-nums text-foreground hover:bg-secondary/70"
                          >
                            {offer.payload.priceMode === "free"
                              ? "Gratuito"
                              : offer.payload.currentPrice !== null
                                ? formatBRL(offer.payload.currentPrice)
                                : "—"}
                          </button>
                        )}

                        <VisibilityBadge state={diag.state} label={diag.label} />

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleEditPublished(offer.id)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
                        >
                          <Edit3 className="size-3.5" aria-hidden />
                          Editar
                        </button>

                        <Link
                          to="/admin/distribuicao"
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
                        >
                          <Send className="size-3.5" aria-hidden />
                          Divulgar
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </div>
    </AdminShell>
  );
}
