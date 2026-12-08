import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ExternalLink,
  Info,
  Pencil,
  Plus,
  Trash2,
  TrendingDown,
} from "lucide-react";
import { toast } from "sonner";

import { AccountConfirmDialog } from "@/components/account/account-confirm-dialog";
import {
  evaluatePriceTarget,
  parseBRLInput,
  priceTargetValueSchema,
  type PriceTarget,
} from "@/domain/account-tools";
import { productPriceLabel } from "@/domain/products/price-label";
import { getProductRetailerLink } from "@/lib/catalog-links";
import { formatBRL } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

export interface AccountPriceTargetsSectionProps {
  readonly targets: readonly PriceTarget[];
  readonly candidateProducts: readonly Product[];
  readonly productsById: ReadonlyMap<string, Product>;
  readonly onUpsertTarget: (productId: string, targetPrice: number) => void;
  readonly onRemoveTarget: (productId: string) => void;
  readonly onClearTargets: () => void;
  readonly onEditTarget: (product: Product) => void;
}

type TargetFilter = "all" | "reached" | "above";

/**
 * Seção funcional "Metas de preço": permite criar, editar e remover metas em R$
 * para produtos do catálogo/favoritos e compara em tempo real com o preço atual.
 * Mantém transparência sobre armazenamento local e envio futuro de e-mails.
 */
export function AccountPriceTargetsSection({
  targets,
  candidateProducts,
  productsById,
  onUpsertTarget,
  onRemoveTarget,
  onClearTargets,
  onEditTarget,
}: AccountPriceTargetsSectionProps) {
  const [selectedProductId, setSelectedProductId] = useState("");
  const [rawPrice, setRawPrice] = useState("");
  const [formError, setFormError] = useState<string>();
  const [filter, setFilter] = useState<TargetFilter>("all");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const evaluated = useMemo(
    () =>
      targets.map((target) => {
        const product = productsById.get(target.productId);
        return {
          target,
          product,
          evaluation: evaluatePriceTarget(target, product),
        };
      }),
    [targets, productsById],
  );

  const reachedCount = useMemo(
    () => evaluated.filter((item) => item.evaluation.status === "reached").length,
    [evaluated],
  );

  const filtered = useMemo(() => {
    if (filter === "all") return evaluated;
    return evaluated.filter((item) => item.evaluation.status === filter);
  }, [evaluated, filter]);

  const effectiveSelectedId =
    selectedProductId && candidateProducts.some((item) => item.id === selectedProductId)
      ? selectedProductId
      : (candidateProducts[0]?.id ?? "");

  const selectedCandidate = candidateProducts.find((item) => item.id === effectiveSelectedId);

  function handleCreateTarget(event: React.FormEvent) {
    event.preventDefault();
    if (!effectiveSelectedId) {
      setFormError("Escolha um produto disponível para acompanhar.");
      return;
    }
    const parsedNumber = parseBRLInput(rawPrice);
    if (parsedNumber === null) {
      setFormError("Informe um preço-alvo válido em reais (ex.: 149,90).");
      return;
    }
    const validated = priceTargetValueSchema.safeParse(parsedNumber);
    if (!validated.success) {
      setFormError(validated.error.issues[0]?.message ?? "Valor inválido.");
      return;
    }
    onUpsertTarget(effectiveSelectedId, validated.data);
    setRawPrice("");
    setFormError(undefined);
    toast.success(`Meta de preço salva: ${formatBRL(validated.data)}.`);
  }

  return (
    <section aria-labelledby="price-targets-heading" className="space-y-6">
      <div className="sol-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
                <Bell className="size-3.5" strokeWidth={2.2} aria-hidden />
                Metas de preço
              </span>
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-foreground">
                Salvo neste navegador
              </span>
              {reachedCount > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[oklch(0.55_0.13_158/0.14)] px-3 py-1 text-xs font-bold text-[oklch(0.38_0.12_158)]">
                  <CheckCircle2 className="size-3.5" aria-hidden />
                  {reachedCount} {reachedCount === 1 ? "meta atingida" : "metas atingidas"}
                </span>
              ) : null}
            </div>

            <h2 id="price-targets-heading" className="mt-3 text-2xl font-extrabold text-foreground">
              Defina quanto faz sentido pagar.
            </h2>
            <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
              Registre seu preço-alvo para qualquer produto e compare na hora com o valor atual do
              catálogo.
            </p>
          </div>

          {targets.length > 0 ? (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="sol-pill-ghost text-xs sm:text-sm"
            >
              <Trash2 className="size-4 shrink-0" aria-hidden />
              Limpar metas
            </button>
          ) : null}
        </div>

        {/* Criador funcional de meta */}
        <form
          noValidate
          onSubmit={handleCreateTarget}
          className="mt-6 rounded-[1.5rem] border border-border bg-secondary/55 p-4 sm:p-5"
        >
          <p className="text-sm font-extrabold text-foreground">Nova meta de preço</p>
          {candidateProducts.length === 0 ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>
                Ainda não há produtos carregados para criar uma meta. Explore ofertas ou guarde seus
                favoritos primeiro.
              </span>
              <Link to="/ofertas" className="sol-pill text-xs">
                Explorar ofertas
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-3 grid gap-3.5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_auto] sm:items-end">
                <div>
                  <label
                    htmlFor="new-target-product"
                    className="block text-xs font-bold text-foreground"
                  >
                    Produto
                  </label>
                  <select
                    id="new-target-product"
                    value={effectiveSelectedId}
                    onChange={(event) => {
                      setSelectedProductId(event.target.value);
                      setFormError(undefined);
                    }}
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-card px-3 text-sm font-medium text-foreground"
                  >
                    {candidateProducts.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.store} · {productPriceLabel(item)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="new-target-price"
                    className="block text-xs font-bold text-foreground"
                  >
                    Preço-alvo (R$)
                  </label>
                  <input
                    id="new-target-price"
                    inputMode="decimal"
                    value={rawPrice}
                    aria-invalid={Boolean(formError)}
                    onChange={(event) => {
                      setRawPrice(event.target.value);
                      setFormError(undefined);
                    }}
                    placeholder={
                      selectedCandidate && selectedCandidate.currentPrice > 0
                        ? `Ex.: ${(selectedCandidate.currentPrice * 0.9).toFixed(2).replace(".", ",")}`
                        : "Ex.: 149,90"
                    }
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-card px-3.5 text-sm font-semibold text-foreground"
                  />
                </div>

                <button type="submit" className="sol-pill text-sm">
                  <Plus className="size-4 shrink-0" aria-hidden />
                  Salvar meta
                </button>
              </div>

              {selectedCandidate &&
              selectedCandidate.priceMode !== "free" &&
              selectedCandidate.currentPrice > 1 ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Atalho rápido:
                  </span>
                  {[0.9, 0.8, 0.7].map((factor) => {
                    const value = Math.round(selectedCandidate.currentPrice * factor * 100) / 100;
                    const pct = Math.round((1 - factor) * 100);
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => {
                          setRawPrice(value.toFixed(2).replace(".", ","));
                          setFormError(undefined);
                        }}
                        className="sol-chip min-h-9 px-3 text-xs"
                      >
                        -{pct}% ({formatBRL(value)})
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {formError ? (
                <p role="alert" className="mt-2.5 text-xs font-semibold text-destructive">
                  {formError}
                </p>
              ) : null}
            </>
          )}
        </form>

        <p
          role="note"
          className="mt-4 flex items-start gap-2.5 rounded-2xl border border-border bg-secondary/45 p-3.5 text-xs leading-relaxed text-muted-foreground"
        >
          <Info className="mt-0.5 size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
          <span>
            A comparação abaixo usa o preço publicado no catálogo atual. Envio automático de avisos
            por e-mail ou notificação push ainda está{" "}
            <strong className="text-foreground">em breve</strong>.
          </span>
        </p>

        {/* Filtros de status */}
        {targets.length > 0 ? (
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filtrar metas">
            {(
              [
                { id: "all", label: `Todas (${targets.length})` },
                { id: "reached", label: `Meta atingida (${reachedCount})` },
                { id: "above", label: `Aguardando queda (${targets.length - reachedCount})` },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={filter === option.id}
                onClick={() => setFilter(option.id)}
                className={cn("sol-chip text-xs", filter === option.id && "sol-chip-active")}
              >
                {option.label}
              </button>
            ))}
          </div>
        ) : null}

        {/* Lista de metas */}
        {targets.length === 0 ? (
          <div className="mt-6 rounded-[1.5rem] bg-secondary/60 p-8 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
              <TrendingDown className="size-6" strokeWidth={2} aria-hidden />
            </span>
            <h3 className="mt-4 text-lg font-extrabold text-foreground">
              Nenhuma meta de preço definida ainda.
            </h3>
            <p className="mx-auto mt-2 max-w-[44ch] text-sm text-muted-foreground">
              Escolha um produto acima ou clique em <strong>Meta de preço</strong> nos seus
              favoritos para acompanhar o valor ideal.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-6 rounded-[1.5rem] bg-secondary/60 p-6 text-center text-sm text-muted-foreground">
            Nenhuma meta neste filtro no momento.
          </div>
        ) : (
          <ul className="mt-6 space-y-3.5">
            {filtered.map(({ target, product, evaluation }) => {
              const retailerLink = product ? getProductRetailerLink(product) : null;
              return (
                <li
                  key={target.productId}
                  className={cn(
                    "rounded-[1.5rem] border p-4 transition-colors",
                    evaluation.status === "reached"
                      ? "border-[oklch(0.55_0.13_158/0.4)] bg-[oklch(0.55_0.13_158/0.07)]"
                      : "border-border bg-secondary/35",
                  )}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      {product ? (
                        <img
                          src={product.image}
                          alt=""
                          width={64}
                          height={64}
                          className="size-16 shrink-0 rounded-2xl bg-card object-cover"
                        />
                      ) : (
                        <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-secondary text-muted-foreground">
                          <Bell className="size-5" aria-hidden />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {evaluation.status === "reached" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[oklch(0.55_0.13_158/0.16)] px-2.5 py-0.5 text-[0.7rem] font-bold text-[oklch(0.36_0.12_158)]">
                              <CheckCircle2 className="size-3.5" aria-hidden />
                              Meta atingida!
                            </span>
                          ) : evaluation.status === "above" ? (
                            <span className="rounded-full bg-card px-2.5 py-0.5 text-[0.7rem] font-bold text-foreground">
                              Faltam {formatBRL(evaluation.differenceBRL)} (
                              {evaluation.percentAbove}% acima)
                            </span>
                          ) : (
                            <span className="rounded-full bg-card px-2.5 py-0.5 text-[0.7rem] font-bold text-muted-foreground">
                              {evaluation.reason}
                            </span>
                          )}
                          {product ? (
                            <span className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                              {product.store}
                            </span>
                          ) : null}
                        </div>

                        {product ? (
                          <Link
                            to="/ofertas/$slug"
                            params={{ slug: product.slug }}
                            className="mt-1.5 block truncate text-sm font-extrabold text-foreground hover:text-[var(--sol-strong)] sm:text-base"
                          >
                            {product.name}
                          </Link>
                        ) : (
                          <p className="mt-1.5 text-sm font-bold text-muted-foreground">
                            Produto indisponível no catálogo atual
                          </p>
                        )}

                        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs">
                          <span>
                            Sua meta:{" "}
                            <strong className="font-extrabold text-foreground">
                              {formatBRL(target.targetPrice)}
                            </strong>
                          </span>
                          {product && evaluation.status !== "unavailable" ? (
                            <span>
                              Atual no catálogo:{" "}
                              <strong className="font-extrabold text-[var(--sol-strong)]">
                                {productPriceLabel(product)}
                              </strong>
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                      {product && evaluation.status === "reached" && retailerLink ? (
                        <a
                          href={retailerLink.href}
                          target="_blank"
                          rel={retailerLink.rel}
                          className="sol-pill px-4 text-xs"
                        >
                          {retailerLink.isAffiliate
                            ? "Ver oferta na loja (link comissionado)"
                            : "Ver oferta na loja"}
                          <ExternalLink className="size-3.5" aria-hidden />
                        </a>
                      ) : null}

                      {product ? (
                        <button
                          type="button"
                          onClick={() => onEditTarget(product)}
                          className="sol-pill-ghost px-3.5 text-xs"
                        >
                          <Pencil className="size-3.5" aria-hidden />
                          Editar
                        </button>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => {
                          onRemoveTarget(target.productId);
                          toast.success("Meta de preço removida.");
                        }}
                        aria-label={`Remover meta de ${product?.name ?? "produto"}`}
                        className="sol-pill-ghost px-3.5 text-xs hover:border-destructive hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                        Remover
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <AccountConfirmDialog
        open={confirmClearOpen}
        onOpenChange={setConfirmClearOpen}
        title="Limpar todas as metas de preço?"
        description="Todas as metas de preço salvas neste navegador serão removidas."
        confirmLabel="Limpar metas"
        onConfirm={() => {
          onClearTargets();
          setConfirmClearOpen(false);
          toast.success("Metas de preço apagadas deste navegador.");
        }}
      />
    </section>
  );
}
