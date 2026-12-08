/**
 * DISTRIBUIÇÃO DE CONTEÚDO — CENTRAL INTELIGENTE DE OPERAÇÕES (SOLARIS)
 * ---------------------------------------------------------------------------
 * Reaproveita ofertas publicadas e rascunhos prontos/conferidos para gerar
 * peças editáveis de WhatsApp, Telegram, Instagram e SEO.
 */

import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Inbox, Search, Send, Tag } from "lucide-react";

import { DraftStatusBadge, VisibilityBadge } from "@/components/admin/admin-badges";
import { useAdminOutlet } from "@/components/admin/admin-context";
import { AdminShell } from "@/components/admin/admin-shell";
import { DistributionPanel } from "@/components/admin/distribution-panel";
import { diagnosePublicVisibility } from "@/domain/admin/offer-validation";
import type {
  DraftWorkflowStatus,
  OfferDraftPayload,
  PublicOfferStatus,
  PublicVisibilityState,
} from "@/domain/admin/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/distribuicao")({
  component: AdminDistribuicaoRoute,
});

interface SelectableDistributionOffer {
  readonly key: string;
  readonly kind: "published" | "draft";
  readonly id: string;
  readonly draftId: string | null;
  readonly payload: OfferDraftPayload;
  readonly storeName: string;
  readonly categoryLabel: string;
  readonly status: PublicOfferStatus | "draft";
  readonly verifiedAt: string | null;
  readonly visibilityState?: PublicVisibilityState;
  readonly visibilityLabel?: string;
  readonly draftStatus?: DraftWorkflowStatus;
}

function formatOfferPrice(payload: OfferDraftPayload): string {
  if (payload.priceMode === "free" || payload.productType === "free") {
    return "Gratuito";
  }
  if (payload.currentPrice === null) return "Preço pendente";
  return payload.currentPrice.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function AdminDistribuicaoRoute() {
  const { snapshot, onSwitchLocalPersona, switchingPersona } = useAdminOutlet();
  const [query, setQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const storesById = useMemo(
    () => new Map(snapshot.stores.map((s) => [s.id, s])),
    [snapshot.stores],
  );
  const categoriesById = useMemo(
    () => new Map(snapshot.categories.map((c) => [c.id, c])),
    [snapshot.categories],
  );

  const items = useMemo<readonly SelectableDistributionOffer[]>(() => {
    const publishedEntries: SelectableDistributionOffer[] = snapshot.publishedOffers.map(
      (offer) => {
        const store = storesById.get(offer.payload.storeId);
        const category = categoriesById.get(offer.payload.categoryId);
        const diagnosis = diagnosePublicVisibility(offer, {
          storeActive: store?.active,
          categoryActive: category?.active,
        });
        return {
          key: `pub:${offer.id}`,
          kind: "published",
          id: offer.id,
          draftId: offer.draftId,
          payload: offer.payload,
          storeName: store?.name ?? (offer.payload.storeId || "Loja não definida"),
          categoryLabel: category?.label ?? "Sem categoria",
          status: offer.status,
          verifiedAt: offer.verifiedAt,
          visibilityState: diagnosis.state,
          visibilityLabel: diagnosis.label,
        };
      },
    );

    const readyDraftEntries: SelectableDistributionOffer[] = snapshot.drafts
      .filter((draft) => draft.status === "reviewed" || draft.status === "ready_for_review")
      .map((draft) => {
        const store = storesById.get(draft.payload.storeId);
        const category = categoriesById.get(draft.payload.categoryId);
        return {
          key: `draft:${draft.id}`,
          kind: "draft",
          id: draft.id,
          draftId: draft.id,
          payload: draft.payload,
          storeName: store?.name ?? (draft.payload.storeId || "Loja não definida"),
          categoryLabel: category?.label ?? "Sem categoria",
          status: "draft",
          verifiedAt: draft.lastReview?.verifiedAt ?? null,
          draftStatus: draft.status,
        };
      });

    return [...publishedEntries, ...readyDraftEntries];
  }, [snapshot.publishedOffers, snapshot.drafts, storesById, categoriesById]);

  const filteredItems = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) =>
      [
        item.payload.name,
        item.payload.brand,
        item.storeName,
        item.categoryLabel,
        item.payload.couponCodeHint,
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [items, query]);

  const selectedOffer = useMemo(() => {
    if (selectedKey) {
      const exact = items.find((item) => item.key === selectedKey);
      if (exact) return exact;
    }
    return filteredItems[0] ?? items[0] ?? null;
  }, [selectedKey, items, filteredItems]);

  return (
    <AdminShell
      operator={snapshot.operator}
      metrics={snapshot.metrics}
      onSwitchLocalPersona={onSwitchLocalPersona}
      switchingPersona={switchingPersona}
      title="Distribuição de conteúdo"
      subtitle="Reaproveite ofertas cadastradas para gerar peças editáveis de WhatsApp, Telegram, Instagram e SEO."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/configuracoes"
            search={{ secao: "distribuicao" }}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
          >
            Configurar canais
          </Link>
          <Link
            to="/admin/ofertas"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary/70"
          >
            <Tag className="size-3.5" aria-hidden />
            Gerenciar ofertas
          </Link>
        </div>
      }
    >
      {items.length === 0 ? (
        <section className="rounded-xl border border-border bg-card p-8 text-center shadow-sm">
          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-[var(--sol-soft)] text-[var(--sol-strong)]">
            <Send className="size-6" aria-hidden />
          </div>
          <h2 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-foreground">
            Nenhuma oferta pronta para distribuição
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
            Capture e revise uma oferta primeiro. Assim que houver ofertas publicadas ou rascunhos
            prontos/conferidos, você poderá gerar textos de WhatsApp, Telegram, Instagram e SEO em
            um clique.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/admin/captura"
              className="inline-flex min-h-11 sm:min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-95"
            >
              <Inbox className="size-4" aria-hidden />
              Abrir Central de captura
            </Link>
            <Link
              to="/admin/ofertas"
              className="inline-flex min-h-11 sm:min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-secondary/70"
            >
              Ver rascunhos em andamento
            </Link>
          </div>
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Coluna esquerda: lista pesquisável de ofertas */}
          <aside
            aria-label="Selecionar oferta para distribuição"
            className="rounded-lg border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] lg:col-span-5 xl:col-span-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
                Ofertas disponíveis
              </h2>
              <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">
                {filteredItems.length}
              </span>
            </div>

            <div className="relative mt-3">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Filtrar ofertas por nome, loja ou categoria"
                placeholder="Filtrar por produto, loja ou categoria…"
                className="min-h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </div>

            {filteredItems.length === 0 ? (
              <div className="mt-4 rounded-lg border border-border bg-secondary/40 p-4 text-center">
                <p className="text-xs font-semibold text-foreground">
                  Nenhuma oferta corresponde à busca.
                </p>
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="mt-2 text-xs font-semibold text-primary hover:underline"
                >
                  Limpar filtro
                </button>
              </div>
            ) : (
              <ul className="mt-3 max-h-[38rem] space-y-2 overflow-y-auto pr-1">
                {filteredItems.map((item) => {
                  const isSelected = selectedOffer?.key === item.key;
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => setSelectedKey(item.key)}
                        aria-pressed={isSelected}
                        className={cn(
                          "w-full rounded-lg border p-3.5 text-left transition-colors",
                          isSelected
                            ? "border-primary bg-[var(--sol-soft)]/70 shadow-xs"
                            : "border-border bg-background hover:bg-secondary/70",
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
                            {item.storeName}
                          </span>
                          {item.kind === "published" &&
                          item.visibilityState &&
                          item.visibilityLabel ? (
                            <VisibilityBadge
                              state={item.visibilityState}
                              label={item.visibilityLabel}
                            />
                          ) : item.draftStatus ? (
                            <DraftStatusBadge status={item.draftStatus} />
                          ) : null}
                        </div>

                        <p className="mt-1.5 line-clamp-2 text-sm font-semibold leading-snug text-foreground">
                          {item.payload.name || "Oferta sem título"}
                        </p>

                        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                          <span className="truncate text-muted-foreground">
                            {item.categoryLabel}
                          </span>
                          <span className="shrink-0 font-semibold tabular-nums text-foreground">
                            {formatOfferPrice(item.payload)}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          {/* Coluna direita: gerador de distribuição */}
          <section className="space-y-4 lg:col-span-7 xl:col-span-8">
            {selectedOffer ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                  <div className="min-w-0">
                    <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
                      Oferta selecionada · {selectedOffer.storeName} · {selectedOffer.categoryLabel}
                    </p>
                    <h2 className="mt-0.5 truncate text-base font-semibold text-foreground">
                      {selectedOffer.payload.name || "Oferta sem título"}
                    </h2>
                  </div>

                  {selectedOffer.draftId ? (
                    <Link
                      to="/admin/ofertas/$id"
                      params={{ id: selectedOffer.draftId }}
                      className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
                    >
                      Abrir editor
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </Link>
                  ) : null}
                </div>

                <DistributionPanel
                  key={selectedOffer.key}
                  payload={selectedOffer.payload}
                  storeName={selectedOffer.storeName}
                  categoryLabel={selectedOffer.categoryLabel}
                  status={selectedOffer.status}
                  verifiedAt={selectedOffer.verifiedAt}
                  distributionSettings={snapshot.workspaceSettings.distribution}
                />
              </>
            ) : null}
          </section>
        </div>
      )}
    </AdminShell>
  );
}
