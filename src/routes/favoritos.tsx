import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Heart, Info, LoaderCircle, Trash2 } from "lucide-react";

import { ProductModals } from "@/components/home/product-modals";
import { Shell, SolPageHero, SolPageShell } from "@/components/home3/shell";
import { SolProductGrid } from "@/components/home3/sol-product-grid";
import { RecentlyViewedSection } from "@/components/product/recently-viewed-section";
import { useResource } from "@/hooks/use-async-resource";
import { useFavorites } from "@/hooks/use-favorites";
import { useProductModals } from "@/hooks/use-product-modals";
import { productQueries } from "@/services";

import { SITE_URL } from "@/config/site";

/** Aviso obrigatório: os favoritos ainda não pertencem a uma conta. */
const LOCAL_ONLY_NOTICE = "Seus favoritos estão salvos apenas neste dispositivo.";

const REDEEM_CONFIRMATION_MESSAGE =
  "O resgate real será ativado após a integração segura com o sistema de contas e créditos.";

export const Route = createFileRoute("/favoritos")({
  head: () => {
    const title = "Favoritos | EconomizAI";
    const description =
      "Veja as ofertas que você salvou neste dispositivo e os produtos vistos recentemente no EconomizAI.";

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

  return (
    <SolPageShell>
      <SolPageHero
        eyebrow={
          <>
            <Heart className="size-3.5 shrink-0" strokeWidth={2.2} aria-hidden />
            {isAccount ? "Sua conta" : "Preferência local"}
          </>
        }
        title="Favoritos"
        description={
          isAccount
            ? "Ofertas salvas e sincronizadas com sua conta."
            : "Ofertas salvas neste dispositivo. Entre na sua conta para acessar favoritos sincronizados."
        }
      >
        <p className="sol-card flex max-w-2xl items-start gap-3 px-5 py-4 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2} aria-hidden />
          <span>
            {isAccount
              ? "Acesse Minha conta para gerenciar perfil, itens indisponíveis e histórico."
              : LOCAL_ONLY_NOTICE}{" "}
            <a
              className="font-bold text-primary underline underline-offset-4"
              href={isAccount ? "/minha-conta" : "/entrar"}
            >
              {isAccount ? "Minha conta" : "Entrar"}
            </a>
          </span>
        </p>
      </SolPageHero>

      <section className="pb-[clamp(3.5rem,7vw,6rem)] pt-2">
        <Shell>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p role="status" className="text-sm font-semibold text-muted-foreground">
              {count === 0
                ? "Nenhum produto salvo"
                : `${count} ${count === 1 ? "produto salvo" : "produtos salvos"}`}
            </p>

            {count > 0 ? (
              <button
                type="button"
                onClick={clearFavorites}
                disabled={isPending}
                aria-busy={isPending}
                className="sol-pill-ghost text-sm"
              >
                {isPending ? (
                  <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
                ) : (
                  <Trash2 className="size-4 shrink-0" strokeWidth={2} aria-hidden />
                )}
                {isPending ? "Atualizando favoritos…" : "Limpar favoritos"}
              </button>
            ) : null}
          </div>

          <div className="mt-8">
            {favorites.error || accountError ? (
              <div role="alert" className="sol-card p-10 text-center">
                <p className="font-bold text-foreground">
                  Não foi possível carregar seus favoritos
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
            ) : (
              <SolProductGrid
                products={products}
                isLoading={isPending || (favoriteIds.length > 0 && favorites.isLoading)}
                skeletonCount={Math.min(favoriteIds.length, 4)}
                onRedeem={modals.openRedeem}
                onSelect={modals.openDetails}
                emptyState={<FavoritesEmptyState />}
                className="sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              />
            )}
          </div>

          <RecentlyViewedSection
            className="mt-16"
            onRedeem={modals.openRedeem}
            onSelect={modals.openDetails}
          />
        </Shell>
      </section>

      <ProductModals modals={modals} confirmationMessage={REDEEM_CONFIRMATION_MESSAGE} />
    </SolPageShell>
  );
}

/** Estado vazio com o texto e o CTA definidos para a página. */
function FavoritesEmptyState() {
  return (
    <div role="status" className="sol-card p-10 text-center sm:p-14">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
        <Heart className="size-6" strokeWidth={2} aria-hidden />
      </span>

      <h2 className="mt-6 text-2xl font-extrabold tracking-[-0.02em] text-foreground">
        Você ainda não adicionou favoritos
      </h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
        Salve produtos para encontrá-los mais facilmente depois.
      </p>

      <Link to="/ofertas" className="sol-pill mt-8 text-sm">
        Explorar ofertas
        <ArrowRight className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
      </Link>
    </div>
  );
}
