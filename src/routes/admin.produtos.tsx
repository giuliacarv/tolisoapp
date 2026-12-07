/**
 * PRODUTOS BASE — CENTRAL INTELIGENTE DE OPERAÇÕES (SOLARIS)
 * ---------------------------------------------------------------------------
 * Identidade canônica reutilizável, separada das ofertas comerciais por loja.
 */

import { useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  Box,
  CheckCircle2,
  Inbox,
  Layers,
  Loader2,
  Plus,
  Search,
  Tag,
} from "lucide-react";

import { useAdminOutlet } from "@/components/admin/admin-context";
import { ManualDraftDialog } from "@/components/admin/manual-draft-dialog";
import { AdminShell } from "@/components/admin/admin-shell";
import type { CanonicalProductRecord, ProductType } from "@/domain/admin/types";
import { cn } from "@/lib/utils";
import { createManualDraft } from "@/services/admin-service";

export const Route = createFileRoute("/admin/produtos")({
  component: AdminProdutosRoute,
});

const PRODUCT_TYPE_META: Record<
  ProductType,
  { readonly label: string; readonly pillClass: string }
> = {
  physical: {
    label: "Físico",
    pillClass: "bg-secondary text-foreground",
  },
  digital: {
    label: "Digital",
    pillClass: "bg-accent/10 text-accent",
  },
  subscription: {
    label: "Assinatura",
    pillClass: "bg-[var(--sol-soft)] text-[var(--sol-strong)]",
  },
  free: {
    label: "Gratuito",
    pillClass: "bg-saving/12 text-saving",
  },
};

function AdminProductImage({ src, alt }: { readonly src?: string | null; readonly alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <Box className="size-6 text-muted-foreground" aria-hidden />;
  }

  return (
    <img
      src={src}
      alt={alt}
      className="size-full object-contain p-1"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

function AdminProdutosRoute() {
  const { snapshot, refresh, onSwitchLocalPersona, switchingPersona } = useAdminOutlet();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [creatingForId, setCreatingForId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    readonly kind: "error" | "success";
    readonly message: string;
  } | null>(null);

  const categoryLabels = useMemo(
    () => new Map(snapshot.categories.map((cat) => [cat.id, cat.label])),
    [snapshot.categories],
  );

  const liveOfferCountByProductId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const offer of snapshot.publishedOffers) {
      if (offer.catalogProductId) {
        counts.set(offer.catalogProductId, (counts.get(offer.catalogProductId) ?? 0) + 1);
      }
    }
    return counts;
  }, [snapshot.publishedOffers]);

  const filteredProducts = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return snapshot.canonicalProducts;
    return snapshot.canonicalProducts.filter((product) => {
      const typeLabel = PRODUCT_TYPE_META[product.productType]?.label ?? product.productType;
      const categoryLabel = categoryLabels.get(product.defaultCategoryId) ?? "";
      const haystack = [
        product.canonicalName,
        product.brand,
        product.model,
        product.productType,
        typeLabel,
        categoryLabel,
        product.gtinEan ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [snapshot.canonicalProducts, query, categoryLabels]);

  const [manualOpen, setManualOpen] = useState(false);
  const manualRequestIds = useRef(new Map<string, string>());

  async function handleCreateOfferFromProduct(product: CanonicalProductRecord) {
    setFeedback(null);
    setCreatingForId(product.id);
    const requestId = manualRequestIds.current.get(product.id) ?? crypto.randomUUID();
    manualRequestIds.current.set(product.id, requestId);
    try {
      const result = await createManualDraft({
        data: { requestId, catalogProductId: product.id },
      });
      if (result.kind !== "ok") {
        manualRequestIds.current.delete(product.id);
        setFeedback({ kind: "error", message: result.message });
        return;
      }
      await refresh();
      await navigate({
        to: "/admin/ofertas/$id",
        params: { id: result.data.id },
      });
      manualRequestIds.current.delete(product.id);
    } catch (error) {
      setFeedback({
        kind: "error",
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível criar o rascunho a partir deste produto.",
      });
    } finally {
      setCreatingForId(null);
    }
  }

  function handleCreateBlankManualDraft() {
    setManualOpen(true);
  }

  return (
    <AdminShell
      operator={snapshot.operator}
      metrics={snapshot.metrics}
      onSwitchLocalPersona={onSwitchLocalPersona}
      switchingPersona={switchingPersona}
      title="Produtos base"
      subtitle="Identidade canônica reutilizável, separada das ofertas comerciais por loja."
      actions={
        <button
          type="button"
          disabled={creatingForId !== null}
          onClick={() => void handleCreateBlankManualDraft()}
          className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
        >
          {creatingForId === "__manual__" ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Plus className="size-4" strokeWidth={2.4} aria-hidden />
          )}
          Novo rascunho manual
        </button>
      }
    >
      {manualOpen ? <ManualDraftDialog open onOpenChange={setManualOpen} /> : null}
      <div className="space-y-6">
        {feedback ? (
          <div
            role={feedback.kind === "error" ? "alert" : "status"}
            className={cn(
              "flex items-start gap-2.5 rounded-xl border p-4 text-sm",
              feedback.kind === "error"
                ? "border-destructive/30 bg-destructive/10 text-destructive"
                : "border-saving/30 bg-saving/10 text-saving",
            )}
          >
            {feedback.kind === "error" ? (
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            ) : (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
            )}
            <p className="font-medium">{feedback.message}</p>
          </div>
        ) : null}

        {/* Barra de busca e resumo */}
        <section
          aria-label="Filtrar produtos base"
          className="rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-xl">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Buscar produtos base por nome, marca, modelo ou tipo"
                placeholder="Buscar por nome, marca, modelo ou tipo (físico, digital, assinatura)…"
                className="min-h-11 sm:min-h-10 w-full rounded-lg border border-input bg-background pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <Layers className="size-4 text-[var(--sol-strong)]" aria-hidden />
              <span className="tabular-nums">
                Exibindo <strong className="text-foreground">{filteredProducts.length}</strong> de{" "}
                <strong className="text-foreground">{snapshot.canonicalProducts.length}</strong>{" "}
                {snapshot.canonicalProducts.length === 1 ? "produto base" : "produtos base"}
              </span>
            </div>
          </div>
        </section>

        {/* Estado vazio */}
        {snapshot.canonicalProducts.length === 0 ? (
          <section className="rounded-xl border border-border bg-card p-8 text-center shadow-sm">
            <div className="mx-auto grid size-12 place-items-center rounded-xl bg-[var(--sol-soft)] text-[var(--sol-strong)]">
              <Box className="size-6" aria-hidden />
            </div>
            <h2 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-foreground">
              Nenhum produto base registrado ainda
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
              Produtos base são criados automaticamente quando uma oferta é publicada no catálogo,
              consolidando nome canônico, marca, modelo e mídia para reutilização em novas lojas —
              ou você pode começar agora a partir de uma captura ou rascunho manual.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/admin/captura"
                className="inline-flex min-h-11 sm:min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-95"
              >
                <Inbox className="size-4" aria-hidden />
                Ir para Central de captura
              </Link>
              <button
                type="button"
                disabled={creatingForId !== null}
                onClick={() => void handleCreateBlankManualDraft()}
                className="inline-flex min-h-11 sm:min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-secondary/70"
              >
                <Plus className="size-4" aria-hidden />
                Criar rascunho manual
              </button>
            </div>
          </section>
        ) : filteredProducts.length === 0 ? (
          <section className="rounded-xl border border-border bg-card p-8 text-center shadow-sm">
            <p className="text-sm font-semibold text-foreground">
              Nenhum produto base encontrado para &ldquo;{query.trim()}&rdquo;.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Tente buscar apenas pela marca, modelo ou limpe o filtro para ver o catálogo completo.
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-4 inline-flex min-h-9 items-center rounded-lg border border-border bg-secondary px-3.5 text-xs font-semibold text-foreground hover:bg-secondary/70"
            >
              Limpar busca
            </button>
          </section>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredProducts.map((product) => {
              const typeMeta = PRODUCT_TYPE_META[product.productType] ?? PRODUCT_TYPE_META.physical;
              const categoryLabel =
                categoryLabels.get(product.defaultCategoryId) ?? "Sem categoria padrão";
              const linkedCount = Math.max(
                product.linkedOfferCount,
                liveOfferCountByProductId.get(product.id) ?? 0,
              );
              const isCreating = creatingForId === product.id;

              return (
                <article
                  key={product.id}
                  className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:bg-secondary/70"
                >
                  <div className="flex items-start gap-4">
                    <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-secondary/50">
                      <AdminProductImage src={product.baseImageUrl} alt={product.canonicalName} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold",
                            typeMeta.pillClass,
                          )}
                        >
                          {typeMeta.label}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-secondary/70 px-2.5 py-0.5 text-[0.7rem] font-semibold text-muted-foreground">
                          {categoryLabel}
                        </span>
                      </div>

                      <h2 className="mt-2 line-clamp-2 text-base font-semibold leading-snug text-foreground">
                        {product.canonicalName}
                      </h2>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {[product.brand, product.model].filter(Boolean).join(" · ") ||
                          "Marca/modelo ainda não detalhados"}
                        {product.gtinEan ? (
                          <span className="ml-2 font-mono text-[0.7rem] text-muted-foreground/80">
                            EAN {product.gtinEan}
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                      <Tag className="size-3.5 text-[var(--sol-strong)]" aria-hidden />
                      <span className="tabular-nums">
                        <strong className="text-foreground">{linkedCount}</strong>{" "}
                        {linkedCount === 1 ? "oferta vinculada" : "ofertas vinculadas"}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={creatingForId !== null}
                      onClick={() => void handleCreateOfferFromProduct(product)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
                    >
                      {isCreating ? (
                        <>
                          <Loader2 className="size-3.5 animate-spin" aria-hidden />
                          Criando rascunho…
                        </>
                      ) : (
                        <>
                          <Plus className="size-3.5" strokeWidth={2.5} aria-hidden />
                          Nova oferta deste produto
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
