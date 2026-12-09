import { Link, createFileRoute } from "@tanstack/react-router";
import { Info, LoaderCircle, Trash2 } from "lucide-react";

import { brand } from "@/components/brand/assets";
import { CartView } from "@/components/brand/cart-view";

import { ProductModals } from "@/components/home/product-modals";
import { Shell, SolPageShell } from "@/components/home3/shell";
import { RecentlyViewedSection } from "@/components/product/recently-viewed-section";
import { useAccount } from "@/hooks/use-account";
import { useAccountTools } from "@/hooks/use-account-tools";
import { useResource } from "@/hooks/use-async-resource";
import { useFavorites } from "@/hooks/use-favorites";
import { useProductModals } from "@/hooks/use-product-modals";
import { couponQueries, productQueries } from "@/services";

import { SITE_URL } from "@/config/site";

const LOCAL_ONLY_NOTICE = "Seus favoritos ficam neste dispositivo.";

export const Route = createFileRoute("/favoritos")({
  head: () => {
    const title = "Meu carrinho | pescapromo.com";
    const description =
      "Veja os achados que você salvou e os produtos vistos recentemente no pescapromo.com.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "noindex" },
        { property: "og:type", content: "website" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `${SITE_URL}/favoritos` },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: FavoritesPage,
});

function FavoritesPage() {
  const {
    favoriteIds,
    count,
    clearFavorites,
    toggleFavorite,
    refetch: refetchAccountFavorites,
    isAccount,
    isPending,
    isFetching,
    error: accountError,
  } = useFavorites();
  const modals = useProductModals();

  const favorites = useResource(productQueries.byIds(favoriteIds));
  const isRetrying = isFetching || favorites.isFetching;
  const products = favorites.data ?? [];
  const account = useAccount();
  const tools = useAccountTools(account.data?.user?.id);
  const allCoupons = useResource(couponQueries.list());
  const coupons = (allCoupons.data ?? []).filter((coupon) =>
    tools.state.savedCouponIds.includes(coupon.id),
  );
  const loading = isPending || (favoriteIds.length > 0 && favorites.isLoading);
  const isEmpty = count === 0 && coupons.length === 0;

  return (
    <SolPageShell>
      <section className="tl pb-12 pt-3 lg:pt-8">
        <Shell className="!px-3 lg:!px-[var(--gutter)]">
          <h1 className="disp sr-only m-0 lg:not-sr-only lg:text-[56px]">Meu carrinho</h1>
          <p className="m-0 px-1 text-[15px] text-muted-foreground lg:mt-3">
            Junte o que você quer, veja quanto vai dar e resgate quando fizer sentido.
          </p>
          {isAccount ? null : (
            <p className="m-0 mt-3 flex items-start gap-3 rounded-3xl bg-[var(--surface)] px-4 py-3 text-[13px] text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <span>
                {LOCAL_ONLY_NOTICE}{" "}
                <a className="font-bold text-primary underline underline-offset-4" href="/entrar">
                  Entrar
                </a>
              </span>
            </p>
          )}

          {count > 0 ? (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 px-1">
              <p role="status" className="m-0 text-sm font-semibold text-muted-foreground">
                {`${count} ${count === 1 ? "achado guardado" : "achados guardados"}`}
              </p>
              <button
                type="button"
                onClick={clearFavorites}
                disabled={isPending}
                aria-busy={isPending}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 border-0 bg-transparent text-sm font-bold text-foreground underline underline-offset-4"
              >
                {isPending ? (
                  <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
                ) : (
                  <Trash2 className="size-4 shrink-0" aria-hidden />
                )}
                {isPending ? "Atualizando favoritos…" : "Limpar favoritos"}
              </button>
            </div>
          ) : null}

          <div className="mt-3">
            {favorites.error || accountError ? (
              <div role="alert" className="sol-card p-10 text-center">
                <p className="font-bold text-foreground">
                  Não conseguimos carregar seus favoritos agora.
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {favorites.error ?? accountError?.message}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (accountError) refetchAccountFavorites();
                    favorites.refetch();
                  }}
                  disabled={isRetrying}
                  aria-busy={isRetrying}
                  className="sol-pill mt-6 text-sm"
                >
                  {isRetrying ? "Tentando novamente…" : "Tentar novamente"}
                </button>
              </div>
            ) : loading ? (
              <div
                role="status"
                aria-busy="true"
                aria-label="Carregando ofertas"
                className="flex flex-col gap-3"
              >
                {Array.from({ length: Math.max(1, Math.min(favoriteIds.length, 4)) }).map(
                  (_, index) => (
                    <div
                      key={index}
                      className="h-[92px] animate-pulse rounded-3xl bg-[var(--tint)]"
                    />
                  ),
                )}
              </div>
            ) : isEmpty ? (
              <FavoritesEmptyState />
            ) : (
              <CartView
                products={products}
                coupons={coupons}
                isPending={isPending}
                onRemoveProduct={(product) => toggleFavorite(product.id, product.symbolicFallback)}
                onRemoveCoupon={(coupon) => tools.toggleSavedCoupon(coupon.id)}
                onDetails={modals.openDetails}
              />
            )}
          </div>

          <RecentlyViewedSection className="mt-16" onSelect={modals.openDetails} />
        </Shell>
      </section>

      <ProductModals modals={modals} />
    </SolPageShell>
  );
}

/** Estado vazio com o texto e o CTA definidos para a página. */
function FavoritesEmptyState() {
  return (
    <div role="status" className="rounded-[30px] bg-[var(--surface)] px-6 py-10 text-center">
      <img src={brand.lisoDormindo} alt="" className="mx-auto size-40" />
      <h2 className="disp m-0 mt-4 text-[30px] leading-none">Nenhum achado guardado</h2>
      <p className="mx-auto mb-0 mt-3 max-w-md text-[15px] text-muted-foreground">
        Toque no coração de uma oferta para guardar aqui.
      </p>
      <Link to="/ofertas" className="tl-btn tl-btn--pop mt-6">
        Ver ofertas
      </Link>
    </div>
  );
}
