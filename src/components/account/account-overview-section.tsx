import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Download,
  Heart,
  type LucideIcon,
} from "lucide-react";

import { productPriceLabel } from "@/domain/products/price-label";
import { type AccountSectionId } from "@/domain/account-dashboard";
import { RECENTLY_VIEWED_LIMIT } from "@/lib/local-preferences";
import type { Product } from "@/types";

export interface AccountOverviewSectionProps {
  readonly favoriteIds: readonly string[];
  readonly recentIds: readonly string[];
  readonly productsById: ReadonlyMap<string, Product>;
  readonly productsLoading: boolean;
  readonly localPendingFavorites: number;
  readonly localPendingRecent: number;
  readonly priceTargetsCount: number;
  readonly reachedTargetsCount: number;
  readonly savedCouponsCount: number;
  readonly customListsCount: number;
  readonly onNavigate: (section: AccountSectionId) => void;
}

/**
 * Visão geral do painel do cliente: exibe métricas da conta, ferramentas ativas
 * no navegador e prévias dos achados.
 */
export function AccountOverviewSection({
  favoriteIds,
  recentIds,
  productsById,
  productsLoading,
  localPendingFavorites,
  localPendingRecent,
  priceTargetsCount,
  reachedTargetsCount,
  savedCouponsCount,
  customListsCount,
  onNavigate,
}: AccountOverviewSectionProps) {
  const totalLocalPending = localPendingFavorites + localPendingRecent;
  const recentFillPercent = Math.min(
    100,
    Math.round((recentIds.length / RECENTLY_VIEWED_LIMIT) * 100),
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Destaque real quando alguma meta de preço já foi atingida no catálogo */}
      {reachedTargetsCount > 0 ? (
        <div
          role="status"
          className="sol-card flex flex-col gap-4 border border-[oklch(0.55_0.13_158/0.35)] bg-[oklch(0.55_0.13_158/0.09)] p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[oklch(0.55_0.13_158/0.16)] text-[oklch(0.36_0.12_158)]">
              <CheckCircle2 className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-extrabold text-foreground">
                {reachedTargetsCount}{" "}
                {reachedTargetsCount === 1
                  ? "meta de preço foi atingida no catálogo atual!"
                  : "metas de preço foram atingidas no catálogo atual!"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Confira o valor e as condições na loja antes de decidir.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("alertas")}
            className="sol-pill shrink-0 text-xs sm:text-sm"
          >
            Ver metas atingidas
            <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      ) : null}

      {totalLocalPending > 0 ? (
        <section className="sol-card flex flex-col gap-4 border-primary/20 bg-primary/[0.045] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
              <Download className="size-5" strokeWidth={2.1} aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-foreground">
                Traga para sua conta os achados guardados neste navegador.
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {[
                  localPendingFavorites > 0
                    ? `${localPendingFavorites} ${localPendingFavorites === 1 ? "favorito" : "favoritos"}`
                    : null,
                  localPendingRecent > 0
                    ? `${localPendingRecent} ${localPendingRecent === 1 ? "item de histórico" : "itens de histórico"}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(localPendingFavorites > 0 ? "favoritos" : "historico")}
            className="sol-pill shrink-0 text-xs sm:text-sm"
          >
            Revisar importação
            <ArrowRight className="size-4" aria-hidden />
          </button>
        </section>
      ) : null}

      {/* Cartões de resumo com dados reais */}
      <section
        aria-label="Resumo da sua conta"
        className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:grid-cols-3"
      >
        <article className="sol-card flex min-h-[11rem] flex-col justify-between border-t-2 border-t-primary bg-primary/[0.025] p-4 sm:min-h-[12rem] sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
              <Heart className="size-5" strokeWidth={2.2} aria-hidden />
            </span>
          </div>
          <div className="mt-4">
            <p className="text-xs font-semibold text-muted-foreground">Achados guardados</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums text-foreground">
              {favoriteIds.length}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("favoritos")}
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full text-xs font-bold text-[var(--sol-strong)] hover:underline"
          >
            Abrir favoritos
            <ArrowRight className="size-3.5" aria-hidden />
          </button>
        </article>

        <article className="sol-card flex min-h-[11rem] flex-col justify-between border-t-2 border-t-primary p-4 sm:min-h-[12rem] sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
              <Clock className="size-5" strokeWidth={2.2} aria-hidden />
            </span>
          </div>
          <div className="mt-4">
            <p className="text-xs font-semibold text-muted-foreground">Vistos recentemente</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums text-foreground">
              {recentIds.length}
              <span className="text-base font-bold text-muted-foreground">
                /{RECENTLY_VIEWED_LIMIT}
              </span>
            </p>
            <div
              aria-hidden
              className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary"
            >
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${recentFillPercent}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("historico")}
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full text-xs font-bold text-[var(--sol-strong)] hover:underline"
          >
            Rever produtos
            <ArrowRight className="size-3.5" aria-hidden />
          </button>
        </article>

        <article className="sol-card flex min-h-[11rem] flex-col justify-between border-t-2 border-t-primary p-4 min-[360px]:col-span-2 sm:min-h-[12rem] sm:p-5 lg:col-span-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
              <Bell className="size-5" strokeWidth={2.2} aria-hidden />
            </span>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-[0.7rem] font-bold text-foreground">
              Navegador
            </span>
          </div>
          <div className="mt-4">
            <p className="text-xs font-semibold text-muted-foreground">Metas e organização</p>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="whitespace-nowrap text-lg font-extrabold tracking-tight text-foreground">
                {priceTargetsCount}
                <span className="ml-1 text-xs font-semibold text-muted-foreground">
                  {priceTargetsCount === 1 ? "meta" : "metas"}
                </span>
              </span>
              <span className="whitespace-nowrap text-lg font-extrabold tracking-tight text-foreground">
                {customListsCount}
                <span className="ml-1 text-xs font-semibold text-muted-foreground">
                  {customListsCount === 1 ? "lista" : "listas"}
                </span>
              </span>
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {savedCouponsCount > 0
                ? `${savedCouponsCount} ${savedCouponsCount === 1 ? "cupom salvo" : "cupons salvos"} neste navegador.`
                : "Organize coleções, metas de preço e cupons."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("alertas")}
            className="mt-3 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full text-xs font-bold text-[var(--sol-strong)] hover:underline"
          >
            Gerenciar metas
            <ArrowRight className="size-3.5" aria-hidden />
          </button>
        </article>
      </section>

      {/* Prévia lado a lado de Favoritos + Histórico */}
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <OverviewProductPreviewCard
          headingId="overview-favorites-heading"
          title="Seus achados guardados."
          subtitle="Itens salvos na sua conta para decidir na hora certa."
          ids={favoriteIds.slice(0, 3)}
          totalCount={favoriteIds.length}
          emptyIcon={Heart}
          productsById={productsById}
          loading={productsLoading}
          emptyText="Encontrou algo que gostou? Guarde aqui para rever depois."
          ctaLabel="Ver todos os favoritos"
          onViewAll={() => onNavigate("favoritos")}
        />

        <OverviewProductPreviewCard
          headingId="overview-recent-heading"
          title="Vistos recentemente"
          subtitle="Aquele achado que você viu e quase deixou escapar."
          ids={recentIds.slice(0, 3)}
          totalCount={recentIds.length}
          emptyIcon={Clock}
          productsById={productsById}
          loading={productsLoading}
          emptyText="Você ainda não viu nenhum achado por aqui."
          ctaLabel="Rever produtos"
          onViewAll={() => onNavigate("historico")}
        />
      </div>
    </div>
  );
}

function OverviewProductPreviewCard({
  headingId,
  title,
  subtitle,
  emptyIcon: EmptyIcon,
  ids,
  totalCount,
  productsById,
  loading,
  emptyText,
  ctaLabel,
  onViewAll,
}: {
  readonly headingId: string;
  readonly title: string;
  readonly subtitle: string;
  readonly emptyIcon: LucideIcon;
  readonly ids: readonly string[];
  readonly totalCount: number;
  readonly productsById: ReadonlyMap<string, Product>;
  readonly loading: boolean;
  readonly emptyText: string;
  readonly ctaLabel: string;
  readonly onViewAll: () => void;
}) {
  return (
    <section aria-labelledby={headingId} className="sol-card flex flex-col p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={headingId} className="text-lg font-extrabold text-foreground">
            {title}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
        </div>
        {totalCount > 0 ? (
          <button
            type="button"
            onClick={onViewAll}
            className="sol-pill-ghost shrink-0 px-3.5 text-xs"
          >
            {ctaLabel} ({totalCount})
          </button>
        ) : null}
      </div>

      {loading && ids.length > 0 ? (
        <div role="status" aria-busy="true" className="mt-5 space-y-3">
          <span className="sr-only">Carregando produtos…</span>
          {ids.map((id) => (
            <div key={id} className="flex items-center gap-3 rounded-2xl bg-secondary/50 p-3">
              <div className="size-12 shrink-0 animate-pulse rounded-xl bg-secondary" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-3.5 w-3/4 animate-pulse rounded-full bg-secondary" />
                <div className="h-3 w-1/3 animate-pulse rounded-full bg-secondary" />
              </div>
            </div>
          ))}
        </div>
      ) : ids.length === 0 ? (
        <div className="mt-4 flex min-h-36 flex-col justify-center rounded-[1.35rem] border border-dashed border-border bg-secondary/35 p-4 sm:min-h-40 sm:p-5">
          <span className="mb-3 grid size-10 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
            <EmptyIcon className="size-5" strokeWidth={2.1} aria-hidden />
          </span>
          <p className="max-w-[38ch] text-sm leading-relaxed text-muted-foreground">{emptyText}</p>
          <Link to="/ofertas" className="sol-pill-ghost mt-3 min-h-10 self-start px-3 text-xs">
            Explorar ofertas
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      ) : (
        <ul className="mt-5 space-y-2.5">
          {ids.map((id) => {
            const product = productsById.get(id);
            return (
              <li key={id}>
                {product ? (
                  <Link
                    to="/ofertas/$slug"
                    params={{ slug: product.slug }}
                    className="flex items-center gap-3.5 rounded-2xl border border-border/70 bg-secondary/35 p-2.5 transition-colors hover:border-primary/40 hover:bg-secondary/70"
                  >
                    <img
                      src={product.image}
                      alt=""
                      width={52}
                      height={52}
                      className="size-13 shrink-0 rounded-xl bg-card object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-foreground">{product.name}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                        <span>{product.store}</span>
                        <span aria-hidden>·</span>
                        <strong className="font-bold text-foreground">
                          {productPriceLabel(product)}
                        </strong>
                      </p>
                    </div>
                    <ArrowRight
                      className="size-4 shrink-0 text-muted-foreground"
                      strokeWidth={2}
                      aria-hidden
                    />
                  </Link>
                ) : (
                  <div className="rounded-2xl border border-border/70 bg-secondary/35 px-3.5 py-3 text-xs text-muted-foreground">
                    Produto indisponível no catálogo atual
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
