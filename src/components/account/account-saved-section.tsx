import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Clock,
  Download,
  ExternalLink,
  FolderHeart,
  Heart,
  LoaderCircle,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";

import { AccountConfirmDialog } from "@/components/account/account-confirm-dialog";
import { filterAndSortSavedProducts, type SavedSortOrder } from "@/domain/account-dashboard";
import { productPriceLabel } from "@/domain/products/price-label";
import {
  formatUnavailableLabel,
  getProductUnavailableReason,
} from "@/domain/products/product-rules";
import { getProductRetailerLink } from "@/lib/catalog-links";
import { formatBRL } from "@/lib/format";
import { RECENTLY_VIEWED_LIMIT } from "@/lib/local-preferences";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

export interface AccountSavedSectionProps {
  readonly kind: "favorites" | "recent";
  readonly ids: readonly string[];
  readonly favoriteIdSet?: ReadonlySet<string>;
  readonly productsById: ReadonlyMap<string, Product>;
  readonly productsLoading: boolean;
  readonly localPendingCount: number;
  readonly isMutating: boolean;
  readonly isImporting: boolean;
  readonly isClearing: boolean;
  readonly pendingItemId?: string;
  readonly priceTargetsByProductId?: ReadonlyMap<string, number>;
  readonly listCountByProductId?: ReadonlyMap<string, number>;
  readonly onImport: () => void;
  readonly onClear: () => void;
  readonly onRemoveFavorite?: (id: string) => void;
  readonly onToggleFavorite?: (id: string, nextSaved: boolean) => void;
  readonly onOpenPriceTarget?: (product: Product) => void;
  readonly onOpenAddToList?: (product: Product) => void;
}

/**
 * Seção unificada para Favoritos ("Achados guardados") e Histórico ("Vistos recentemente").
 * Mantém busca/ordenação local sobre dados reais da conta, importação explícita
 * do navegador, confirmação acessível antes de limpar e ações por produto.
 */
export function AccountSavedSection({
  kind,
  ids,
  favoriteIdSet,
  productsById,
  productsLoading,
  localPendingCount,
  isMutating,
  isImporting,
  isClearing,
  pendingItemId,
  priceTargetsByProductId,
  listCountByProductId,
  onImport,
  onClear,
  onRemoveFavorite,
  onToggleFavorite,
  onOpenPriceTarget,
  onOpenAddToList,
}: AccountSavedSectionProps) {
  const [term, setTerm] = useState("");
  const [sort, setSort] = useState<SavedSortOrder>("recent");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const isFavorites = kind === "favorites";
  const headingId = isFavorites ? "favorites-heading" : "recent-heading";

  const entries = useMemo(
    () => filterAndSortSavedProducts(ids, productsById, { term, sort }),
    [ids, productsById, term, sort],
  );

  const hasFilters = term.trim().length > 0 || sort !== "recent";

  return (
    <section aria-labelledby={headingId} className="space-y-5">
      {/* Cabeçalho principal da lista */}
      <div className="sol-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
                {isFavorites ? (
                  <Heart className="size-3.5" strokeWidth={2.2} aria-hidden />
                ) : (
                  <Clock className="size-3.5" strokeWidth={2.2} aria-hidden />
                )}
                {isFavorites ? "Favoritos" : "Histórico"}
              </span>
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold tabular-nums text-foreground">
                {isFavorites
                  ? `${ids.length} ${ids.length === 1 ? "achado" : "achados"}`
                  : `${ids.length} de ${RECENTLY_VIEWED_LIMIT}`}
              </span>
            </div>

            <h2 id={headingId} className="mt-3 text-2xl font-extrabold text-foreground">
              {isFavorites
                ? "Seus achados guardados."
                : "Aquele achado que você viu e quase deixou escapar."}
            </h2>

            <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
              {isFavorites
                ? "Os favoritos desta conta ficam disponíveis nos dispositivos em que você entrar."
                : `Até ${RECENTLY_VIEWED_LIMIT} produtos, do mais recente ao mais antigo, sincronizados na sua conta.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isFavorites ? (
              <Link to="/favoritos" className="sol-pill-ghost text-xs sm:text-sm">
                Ver todos os favoritos
                <ArrowUpRight className="size-4 shrink-0" aria-hidden />
              </Link>
            ) : null}

            <button
              type="button"
              disabled={isMutating || ids.length === 0}
              aria-busy={isClearing}
              onClick={() => setConfirmClearOpen(true)}
              className="sol-pill-ghost text-xs sm:text-sm disabled:cursor-not-allowed disabled:opacity-55"
            >
              {isClearing ? (
                <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
              ) : (
                <Trash2 className="size-4 shrink-0" strokeWidth={2} aria-hidden />
              )}
              {isClearing
                ? isFavorites
                  ? "Limpando favoritos…"
                  : "Limpando histórico…"
                : isFavorites
                  ? "Limpar favoritos"
                  : "Limpar histórico"}
            </button>
          </div>
        </div>

        {/* Bloco de importação local explícita */}
        <div className="mt-6 flex flex-col gap-4 rounded-[1.5rem] border border-border bg-secondary/65 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-foreground">
                Traga para sua conta os achados guardados neste navegador.
              </p>
              {localPendingCount > 0 ? (
                <span className="rounded-full bg-primary/12 px-2.5 py-0.5 text-[0.7rem] font-bold text-[var(--sol-strong)]">
                  {localPendingCount}{" "}
                  {localPendingCount === 1
                    ? "encontrado neste dispositivo"
                    : "encontrados neste dispositivo"}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Somente itens disponíveis e elegíveis no catálogo atual podem ser importados.
              {!isFavorites
                ? ` O histórico da conta mantém os ${RECENTLY_VIEWED_LIMIT} produtos mais recentes.`
                : ""}
            </p>
          </div>

          <button
            type="button"
            disabled={isMutating}
            aria-busy={isImporting}
            onClick={onImport}
            className="sol-pill-ghost shrink-0 text-xs sm:text-sm"
          >
            {isImporting ? (
              <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
            ) : (
              <Download
                className="size-4 shrink-0 text-[var(--sol-strong)]"
                strokeWidth={2.2}
                aria-hidden
              />
            )}
            {isImporting
              ? isFavorites
                ? "Importando favoritos…"
                : "Importando histórico…"
              : isFavorites
                ? "Importar favoritos deste dispositivo"
                : "Importar histórico deste dispositivo"}
          </button>
        </div>

        {/* Barra de filtro e ordenação local (exibida quando há múltiplos itens) */}
        {ids.length >= 2 ? (
          <div className="mt-6 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <label htmlFor={`filter-${kind}`} className="sr-only">
                Filtrar {isFavorites ? "achados guardados" : "produtos vistos"}
              </label>
              <Search
                className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={2}
                aria-hidden
              />
              <input
                id={`filter-${kind}`}
                type="search"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder={
                  isFavorites ? "Buscar entre seus achados guardados…" : "Buscar no seu histórico…"
                }
                maxLength={100}
                className="min-h-11 w-full rounded-full border border-border bg-background pl-11 pr-4 text-sm text-foreground placeholder:text-muted-foreground"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor={`sort-${kind}`} className="sr-only">
                Ordenar lista
              </label>
              <select
                id={`sort-${kind}`}
                value={sort}
                onChange={(event) => setSort(event.target.value as SavedSortOrder)}
                className="min-h-11 rounded-full border border-border bg-card px-4 text-xs font-semibold text-foreground sm:text-sm"
              >
                <option value="recent">Mais recentes</option>
                <option value="lowest_price">Menor preço</option>
                <option value="highest_discount">Maior desconto</option>
              </select>

              {hasFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setTerm("");
                    setSort("recent");
                  }}
                  className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-xs font-bold text-[var(--sol-strong)] hover:underline"
                >
                  <X className="size-3.5" aria-hidden />
                  Limpar filtros
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Conteúdo da lista */}
        {productsLoading && ids.length > 0 ? (
          <div role="status" aria-busy="true" className="mt-6 space-y-3">
            <span className="sr-only">Carregando produtos…</span>
            {ids.slice(0, 3).map((id) => (
              <div
                key={id}
                className="flex items-center gap-4 rounded-[1.5rem] border border-border bg-secondary/40 p-4"
              >
                <div className="size-16 shrink-0 animate-pulse rounded-2xl bg-secondary" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-3.5 w-28 animate-pulse rounded-full bg-secondary" />
                  <div className="h-4 w-3/4 animate-pulse rounded-full bg-secondary" />
                  <div className="h-3.5 w-1/3 animate-pulse rounded-full bg-secondary" />
                </div>
              </div>
            ))}
          </div>
        ) : ids.length === 0 ? (
          <div className="mt-6 rounded-[1.5rem] bg-secondary/60 p-8 text-center sm:p-10">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
              {isFavorites ? (
                <Heart className="size-6" strokeWidth={2} aria-hidden />
              ) : (
                <Clock className="size-6" strokeWidth={2} aria-hidden />
              )}
            </span>
            <h3 className="mt-4 text-lg font-extrabold text-foreground">
              {isFavorites
                ? "Encontrou algo que gostou? Guarde aqui para rever depois."
                : "Você ainda não viu nenhum achado por aqui."}
            </h3>
            <p className="mx-auto mt-2 max-w-[44ch] text-sm text-muted-foreground">
              {isFavorites
                ? "Quando você favoritar uma oferta no pescapromo.com, ela aparece aqui sincronizada com sua conta."
                : "Os produtos que você abrir enquanto estiver conectado ficam registrados nesta lista."}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link to="/ofertas" className="sol-pill text-sm">
                Explorar ofertas
                <ArrowRight className="size-4 shrink-0" aria-hidden />
              </Link>
              <Link to="/cupons" className="sol-pill-ghost text-sm">
                Encontrar cupons
              </Link>
            </div>
          </div>
        ) : entries.length === 0 ? (
          <div className="mt-6 rounded-[1.5rem] bg-secondary/60 p-8 text-center">
            <p className="text-base font-bold text-foreground">
              Nenhum item encontrado com esse filtro.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Tente outro termo ou limpe os filtros para ver toda a sua lista.
            </p>
            <button
              type="button"
              onClick={() => {
                setTerm("");
                setSort("recent");
              }}
              className="sol-pill-ghost mt-4 text-sm"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <ul className="mt-6 space-y-3.5">
            {entries.map(({ id, product }) => {
              const unavailable = product ? getProductUnavailableReason(product) : null;
              const retailerLink = product ? getProductRetailerLink(product) : null;
              const isItemPending = pendingItemId === id;
              const alreadyFavorited = favoriteIdSet?.has(id) ?? false;
              const targetPrice = priceTargetsByProductId?.get(id);
              const listCount = listCountByProductId?.get(id) ?? 0;

              return (
                <li
                  key={id}
                  className="rounded-[1.5rem] border border-border bg-secondary/35 p-4 transition-colors hover:border-primary/35 hover:bg-secondary/55"
                >
                  {product ? (
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <Link
                        to="/ofertas/$slug"
                        params={{ slug: product.slug }}
                        className="group flex min-w-0 flex-1 items-start gap-4 rounded-xl"
                      >
                        <img
                          src={product.image}
                          alt=""
                          width={76}
                          height={76}
                          className="size-16 shrink-0 rounded-2xl bg-card object-cover sm:size-[4.75rem]"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                              {product.store}
                              {product.verified && !unavailable ? (
                                <ShieldCheck
                                  className="size-3.5 text-[var(--sol-strong)]"
                                  strokeWidth={2.3}
                                  aria-hidden
                                />
                              ) : null}
                            </span>
                            <span className="rounded-full bg-card px-2.5 py-0.5 text-[0.68rem] font-semibold text-muted-foreground">
                              {product.category}
                            </span>
                            {product.discountPercentage > 0 && !unavailable ? (
                              <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[0.68rem] font-bold text-[var(--sol-strong)]">
                                -{product.discountPercentage}%
                              </span>
                            ) : null}
                          </div>

                          <p className="mt-1 line-clamp-2 text-sm font-extrabold text-foreground group-hover:text-[var(--sol-strong)] sm:text-base">
                            {product.name}
                          </p>

                          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                            <span className="text-base font-extrabold tracking-tight text-foreground">
                              {productPriceLabel(product)}
                            </span>
                            {product.priceMode !== "free" &&
                            product.originalPrice > product.currentPrice ? (
                              <span className="text-xs text-muted-foreground line-through">
                                {formatBRL(product.originalPrice)}
                              </span>
                            ) : null}
                            {unavailable ? (
                              <span className="text-xs font-semibold text-muted-foreground">
                                · {formatUnavailableLabel(unavailable)}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </Link>

                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
                        <Link
                          to="/ofertas/$slug"
                          params={{ slug: product.slug }}
                          className="sol-pill-ghost px-3.5 text-xs"
                        >
                          Ver detalhes
                        </Link>

                        {!unavailable && retailerLink ? (
                          <a
                            href={retailerLink.href}
                            target="_blank"
                            rel={retailerLink.rel}
                            className="sol-pill px-4 text-xs"
                          >
                            {retailerLink.isAffiliate
                              ? "Ver oferta na loja (link comissionado)"
                              : "Ver oferta na loja"}
                            <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                          </a>
                        ) : null}

                        {onOpenPriceTarget ? (
                          <button
                            type="button"
                            onClick={() => onOpenPriceTarget(product)}
                            aria-label={
                              targetPrice
                                ? `Editar meta de preço de ${product.name} (${formatBRL(targetPrice)})`
                                : `Definir meta de preço para ${product.name}`
                            }
                            className={cn(
                              "sol-pill-ghost px-3.5 text-xs",
                              targetPrice !== undefined &&
                                "border-primary/40 bg-primary/8 text-[var(--sol-strong)]",
                            )}
                          >
                            <Bell className="size-3.5 shrink-0" aria-hidden />
                            <span>
                              {targetPrice !== undefined
                                ? `Meta: ${formatBRL(targetPrice)}`
                                : "Meta de preço"}
                            </span>
                          </button>
                        ) : null}

                        {onOpenAddToList ? (
                          <button
                            type="button"
                            onClick={() => onOpenAddToList(product)}
                            aria-label={`Organizar ${product.name} em listas`}
                            className={cn(
                              "sol-pill-ghost px-3.5 text-xs",
                              listCount > 0 &&
                                "border-primary/40 bg-primary/8 text-[var(--sol-strong)]",
                            )}
                          >
                            <FolderHeart className="size-3.5 shrink-0" aria-hidden />
                            <span>{listCount > 0 ? `Listas (${listCount})` : "Listas"}</span>
                          </button>
                        ) : null}

                        {isFavorites && onRemoveFavorite ? (
                          <button
                            type="button"
                            disabled={isMutating}
                            aria-busy={isItemPending}
                            aria-label={`${isItemPending ? "Removendo" : "Remover"} ${product.name} dos favoritos`}
                            onClick={() => onRemoveFavorite(id)}
                            className="sol-pill-ghost px-3.5 text-xs hover:border-destructive hover:text-destructive"
                          >
                            {isItemPending ? (
                              <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                            ) : (
                              <Trash2 className="size-3.5 shrink-0" aria-hidden />
                            )}
                            {isItemPending ? "Removendo…" : "Remover dos favoritos"}
                          </button>
                        ) : null}

                        {!isFavorites && onToggleFavorite ? (
                          <button
                            type="button"
                            disabled={isMutating}
                            aria-busy={isItemPending}
                            aria-pressed={alreadyFavorited}
                            aria-label={
                              alreadyFavorited
                                ? `Remover ${product.name} dos favoritos`
                                : `Guardar ${product.name} nos favoritos`
                            }
                            onClick={() => onToggleFavorite(id, !alreadyFavorited)}
                            className={cn(
                              "sol-pill-ghost px-3.5 text-xs",
                              alreadyFavorited &&
                                "border-primary/40 bg-primary/8 text-[var(--sol-strong)]",
                            )}
                          >
                            {isItemPending ? (
                              <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                            ) : (
                              <Heart
                                className={cn(
                                  "size-3.5 shrink-0",
                                  alreadyFavorited && "fill-current",
                                )}
                                aria-hidden
                              />
                            )}
                            {alreadyFavorited ? "Guardado" : "Guardar esse achado"}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm text-muted-foreground">
                        Este produto não está disponível no catálogo atual.
                      </p>
                      {isFavorites && onRemoveFavorite ? (
                        <button
                          type="button"
                          disabled={isMutating}
                          aria-busy={isItemPending}
                          aria-label="Remover produto indisponível dos favoritos"
                          onClick={() => onRemoveFavorite(id)}
                          className="sol-pill-ghost px-3.5 text-xs"
                        >
                          {isItemPending ? "Removendo…" : "Remover dos favoritos"}
                        </button>
                      ) : null}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <AccountConfirmDialog
        open={confirmClearOpen}
        onOpenChange={setConfirmClearOpen}
        title={isFavorites ? "Limpar todos os favoritos?" : "Limpar histórico da conta?"}
        description={
          isFavorites
            ? "Todos os achados guardados serão removidos da sua conta. Itens salvos apenas neste navegador não são apagados."
            : "Limpar os produtos vistos deste histórico? Esta ação remove o histórico salvo na sua conta."
        }
        confirmLabel={isFavorites ? "Limpar favoritos" : "Limpar histórico"}
        pendingLabel={isFavorites ? "Limpando favoritos…" : "Limpando histórico…"}
        isPending={isClearing}
        onConfirm={() => {
          onClear();
          setConfirmClearOpen(false);
        }}
      />
    </section>
  );
}
