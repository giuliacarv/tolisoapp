import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { AccountListsInterestsSection } from "@/components/account/account-lists-interests-section";
import { AccountOverviewSection } from "@/components/account/account-overview-section";
import { AccountPanelShell } from "@/components/account/account-panel-shell";
import { AccountPriceTargetsSection } from "@/components/account/account-price-targets-section";
import {
  AccountPrivacySection,
  AccountProfileSection,
} from "@/components/account/account-profile-security-section";
import { AccountSavedCouponsSection } from "@/components/account/account-saved-coupons-section";
import { AccountSavedSection } from "@/components/account/account-saved-section";
import { AccountWalletSection } from "@/components/account/account-wallet-section";
import { AddToListDialog, PriceTargetDialog } from "@/components/account/account-tool-dialogs";
import { Shell, SolPageShell } from "@/components/home3/shell";
import { CREDIT_QUEST_REWARDS, formatCreditCount } from "@/config/business-rules";
import {
  countPendingLocalImports,
  parseAccountSection,
  type AccountSectionId,
} from "@/domain/account-dashboard";
import { evaluatePriceTarget } from "@/domain/account-tools";
import { accountKeys, useSavedItems } from "@/hooks/use-account";
import { useAccountTools } from "@/hooks/use-account-tools";
import { useLocalIdList } from "@/hooks/use-local-id-list";
import { accountErrorMessage } from "@/lib/account-feedback";
import {
  GUEST_FAVORITES_KEY,
  GUEST_RECENTLY_VIEWED_KEY,
  RECENTLY_VIEWED_LIMIT,
  readStringList,
} from "@/lib/local-preferences";
import {
  clearSavedItems,
  getAccount,
  getProfile,
  importFavorites,
  importRecentViews,
  setFavorite,
  signOut,
} from "@/services/account-service";
import { buildNoIndexHead } from "@/lib/seo";
import { productQueries } from "@/services/queries";
import type { Product } from "@/types";

export const Route = createFileRoute("/minha-conta")({
  head: () => buildNoIndexHead("Minha conta"),
  beforeLoad: async ({ location }) => {
    const account = await getAccount();
    if (!account.user)
      throw redirect({ href: `/entrar?next=${encodeURIComponent(location.href)}` });
    if (account.mfaRequired)
      throw redirect({ href: `/entrar?mfa=1&next=${encodeURIComponent(location.href)}` });
    if (account.user.activation?.overdue) throw redirect({ to: "/confirmar-email" });
    return { accountUser: account.user };
  },
  component: AccountPage,
});

const EMPTY_IDS: readonly string[] = [];

type AccountAction =
  | { kind: "favorite"; id: string; saved: boolean }
  | { kind: "clear"; list: "favorites" | "recent" }
  | { kind: "import" }
  | { kind: "importRecent" }
  | { kind: "logout" };

function AccountPage() {
  const { account, saved, userId } = useSavedItems();
  const user = account.data?.user;
  const { accountUser } = Route.useRouteContext();
  const activation = user?.activation ?? accountUser.activation;
  const client = useQueryClient();

  const [activeSection, setActiveSection] = useState<AccountSectionId>("visao-geral");
  const [priceTargetProduct, setPriceTargetProduct] = useState<Product | null>(null);
  const [addToListProduct, setAddToListProduct] = useState<Product | null>(null);

  useEffect(() => {
    function syncFromHash() {
      setActiveSection(parseAccountSection(window.location.hash));
    }
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  const handleSelectSection = useCallback((section: AccountSectionId) => {
    setActiveSection(section);
    if (typeof window !== "undefined") {
      const nextHash = section === "visao-geral" ? "" : `#${section}`;
      const targetUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
      window.history.replaceState(null, "", targetUrl);
    }
  }, []);

  const localFavorites = useLocalIdList(GUEST_FAVORITES_KEY);
  const localRecent = useLocalIdList(GUEST_RECENTLY_VIEWED_KEY);
  const tools = useAccountTools(userId);

  const profile = useQuery({
    queryKey: accountKeys.profile(userId),
    queryFn: () => getProfile(),
    enabled: Boolean(userId),
    refetchOnWindowFocus: true,
  });

  const favoriteIds = saved.data?.favorites ?? EMPTY_IDS;
  const recentIds = saved.data?.recent ?? EMPTY_IDS;

  const uniqueProductIds = useMemo(() => {
    const fromLists = tools.state.customLists.flatMap((list) => list.productIds);
    const fromTargets = tools.state.priceTargets.map((target) => target.productId);
    return [...new Set([...favoriteIds, ...recentIds, ...fromLists, ...fromTargets])];
  }, [favoriteIds, recentIds, tools.state.customLists, tools.state.priceTargets]);

  const products = useQuery(productQueries.byIds(uniqueProductIds));
  const catalogProducts = useQuery(productQueries.list());

  const mutation = useMutation({
    mutationFn: async (action: AccountAction) => {
      if (action.kind === "favorite") {
        return setFavorite({ data: { productId: action.id, saved: action.saved } });
      }
      if (action.kind === "clear") {
        return clearSavedItems({ data: { kind: action.list } });
      }
      if (action.kind === "import") {
        const localIds = readStringList(GUEST_FAVORITES_KEY).slice(0, 200);
        if (localIds.length === 0) {
          toast("Nenhum item elegível para importar.");
          return { imported: 0, skippedEmpty: true as const };
        }
        return importFavorites({ data: { ids: localIds } });
      }
      if (action.kind === "importRecent") {
        const localIds = readStringList(GUEST_RECENTLY_VIEWED_KEY).slice(0, RECENTLY_VIEWED_LIMIT);
        if (localIds.length === 0) {
          toast("Nenhum item elegível para importar.");
          return { imported: 0, skippedEmpty: true as const };
        }
        return importRecentViews({ data: { ids: localIds } });
      }
      await signOut();
      await client.cancelQueries({ queryKey: accountKeys.private });
      client.removeQueries({ queryKey: accountKeys.private });
      window.location.assign("/");
      return { ok: true };
    },
    onSuccess: async (result, action) => {
      if (action.kind === "logout") return;
      await client.invalidateQueries({ queryKey: accountKeys.saved(userId) });

      if (action.kind === "favorite") {
        toast.success(action.saved ? "Achado guardado!" : "Achado removido dos favoritos.");
      }
      if (
        action.kind === "import" &&
        result &&
        "imported" in result &&
        typeof result.imported === "number" &&
        !("skippedEmpty" in result)
      ) {
        toast.success(
          result.imported > 0
            ? `${result.imported} favoritos importados.`
            : "Nenhum item elegível para importar.",
        );
      }
      if (
        action.kind === "importRecent" &&
        result &&
        "imported" in result &&
        typeof result.imported === "number" &&
        !("skippedEmpty" in result)
      ) {
        toast.success(
          result.imported > 0
            ? `${result.imported} itens de histórico importados.`
            : "Nenhum item elegível para importar.",
        );
      }
      if (action.kind === "clear") {
        toast.success(
          action.list === "favorites"
            ? "Favoritos apagados da sua conta."
            : "Histórico apagado da sua conta.",
        );
      }
    },
    onError: (error) =>
      toast.error(
        accountErrorMessage(error, "Não conseguimos concluir essa ação. Tente novamente."),
      ),
  });

  const byId = useMemo(() => {
    const map = new Map<string, Product>();
    for (const product of catalogProducts.data ?? []) {
      map.set(product.id, product);
    }
    for (const product of products.data ?? []) {
      map.set(product.id, product);
    }
    return map;
  }, [products.data, catalogProducts.data]);

  const candidateProducts = useMemo(() => {
    const seen = new Set<string>();
    const list: Product[] = [];
    for (const id of [...favoriteIds, ...recentIds]) {
      const product = byId.get(id);
      if (product && !seen.has(product.id)) {
        seen.add(product.id);
        list.push(product);
      }
    }
    for (const product of catalogProducts.data ?? []) {
      if (!seen.has(product.id)) {
        seen.add(product.id);
        list.push(product);
      }
    }
    return list;
  }, [favoriteIds, recentIds, byId, catalogProducts.data]);

  const favoriteIdSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const priceTargetsByProductId = useMemo(
    () => new Map(tools.state.priceTargets.map((item) => [item.productId, item.targetPrice])),
    [tools.state.priceTargets],
  );

  const listCountByProductId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const list of tools.state.customLists) {
      for (const productId of list.productIds) {
        counts.set(productId, (counts.get(productId) ?? 0) + 1);
      }
    }
    return counts;
  }, [tools.state.customLists]);

  const reachedTargetsCount = useMemo(
    () =>
      tools.state.priceTargets.filter(
        (target) => evaluatePriceTarget(target, byId.get(target.productId)).status === "reached",
      ).length,
    [tools.state.priceTargets, byId],
  );

  const localPendingFavorites = useMemo(
    () => countPendingLocalImports(localFavorites.ids, favoriteIds),
    [localFavorites.ids, favoriteIds],
  );
  const localPendingRecent = useMemo(
    () => countPendingLocalImports(localRecent.ids, recentIds),
    [localRecent.ids, recentIds],
  );

  const localToolsCount =
    tools.state.priceTargets.length +
    tools.state.savedCouponIds.length +
    tools.state.customLists.length +
    tools.state.interestCategoryIds.length;

  const action = mutation.variables;
  const isLoggingOut = mutation.isPending && action?.kind === "logout";
  const isImporting = mutation.isPending && action?.kind === "import";
  const isImportingRecent = mutation.isPending && action?.kind === "importRecent";
  const isClearingFavorites =
    mutation.isPending && action?.kind === "clear" && action.list === "favorites";
  const isClearingRecent =
    mutation.isPending && action?.kind === "clear" && action.list === "recent";
  const pendingItemId = mutation.isPending && action?.kind === "favorite" ? action.id : undefined;

  if (account.isPending) {
    return (
      <SolPageShell showFooter={false}>
        <Shell className="flex min-h-[calc(100dvh-var(--site-header-height)-var(--site-mobile-nav-height)-env(safe-area-inset-bottom))] py-5 sm:py-8 lg:py-10">
          <div
            role="status"
            aria-busy="true"
            className="grid flex-1 overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-soft lg:grid-cols-[15.5rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)]"
          >
            <span className="sr-only">Verificando sua sessão…</span>
            <aside className="hidden border-r border-border bg-secondary/25 p-4 lg:block">
              <div className="h-12 animate-pulse rounded-xl bg-secondary" />
              <div className="mt-6 space-y-3">
                <div className="h-4 w-24 animate-pulse rounded-full bg-secondary" />
                {Array.from({ length: 7 }, (_, index) => (
                  <div key={index} className="h-11 animate-pulse rounded-xl bg-secondary" />
                ))}
              </div>
            </aside>
            <div className="min-w-0 bg-background/35">
              <div className="border-b border-border bg-card px-5 py-6 sm:px-7 sm:py-7 lg:px-8">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="h-4 w-32 animate-pulse rounded-full bg-secondary" />
                    <div className="h-9 w-52 animate-pulse rounded-full bg-secondary" />
                    <div className="h-4 w-72 max-w-full animate-pulse rounded-full bg-secondary" />
                  </div>
                  <div className="size-12 shrink-0 animate-pulse rounded-full bg-secondary sm:size-14" />
                </div>
                <div className="mt-5 h-12 animate-pulse rounded-xl bg-secondary" />
              </div>
              <div className="space-y-6 p-4 sm:p-6 lg:p-8">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {Array.from({ length: 4 }, (_, index) => (
                    <div key={index} className="sol-card h-44 animate-pulse" />
                  ))}
                </div>
                <div className="grid gap-6 xl:grid-cols-2">
                  <div className="sol-card h-72 animate-pulse" />
                  <div className="sol-card h-72 animate-pulse" />
                </div>
              </div>
            </div>
          </div>
        </Shell>
      </SolPageShell>
    );
  }

  if (account.error) {
    return (
      <SolPageShell>
        <Shell className="py-12">
          <Retry
            error={account.error}
            retry={() => void account.refetch()}
            isFetching={account.isFetching}
          />
        </Shell>
      </SolPageShell>
    );
  }

  if (!user) {
    return (
      <SolPageShell>
        <Shell className="py-12">
          <div className="sol-card max-w-md p-8">
            <p className="text-base font-bold text-foreground">
              Sua sessão terminou. Entre novamente para continuar.
            </p>
            <a href="/entrar" className="sol-pill mt-4 text-sm">
              Entrar novamente
            </a>
          </div>
        </Shell>
      </SolPageShell>
    );
  }

  const displayName = profile.data?.fullName ?? user.name;

  function renderSavedDataBoundary(content: React.ReactNode) {
    if (saved.error) {
      return (
        <Retry
          error={saved.error}
          retry={() => void saved.refetch()}
          isFetching={saved.isFetching}
        />
      );
    }
    if (saved.isPending) {
      return (
        <div role="status" aria-busy="true" className="sol-card space-y-4 p-6 sm:p-8">
          <span className="sr-only">Carregando seus itens…</span>
          <div className="h-6 w-48 animate-pulse rounded-full bg-secondary" />
          <div className="h-16 w-full animate-pulse rounded-2xl bg-secondary" />
          <div className="h-16 w-full animate-pulse rounded-2xl bg-secondary" />
        </div>
      );
    }
    return (
      <>
        {products.error ? (
          <Retry
            error={products.error}
            retry={() => void products.refetch()}
            isFetching={products.isFetching}
          />
        ) : null}
        {content}
      </>
    );
  }

  return (
    <AccountPanelShell
      fullName={displayName}
      email={user.email}
      activeSection={activeSection}
      onSelectSection={handleSelectSection}
      favoritesCount={favoriteIds.length}
      recentCount={recentIds.length}
      priceTargetsCount={tools.state.priceTargets.length}
      savedCouponsCount={tools.state.savedCouponIds.length}
      customListsCount={tools.state.customLists.length}
      isLoggingOut={isLoggingOut}
      isMutating={mutation.isPending}
      onLogout={() => mutation.mutate({ kind: "logout" })}
    >
      {activation?.pending ? (
        <section aria-label="Ativação da conta" className="mb-4 rounded-2xl border bg-card p-4">
          <p className="m-0 text-sm">
            Ative sua conta até{" "}
            {new Intl.DateTimeFormat("pt-BR", {
              dateStyle: "short",
              timeStyle: "short",
              timeZone: "America/Sao_Paulo",
            }).format(new Date(activation.deadline))}{" "}
            para ganhar {formatCreditCount(CREDIT_QUEST_REWARDS.email)}. Abra o link enviado por
            e-mail e informe seu WhatsApp.
          </p>
          <Link to="/confirmar-email" className="mt-2 inline-block text-sm font-semibold underline">
            Solicitar link de ativação
          </Link>
        </section>
      ) : null}
      {activeSection === "visao-geral" ? (
        <AccountWalletSection cartProducts={favoriteIds.flatMap((id) => byId.get(id) ?? [])} />
      ) : null}

      {activeSection === "visao-geral"
        ? renderSavedDataBoundary(
            <AccountOverviewSection
              favoriteIds={favoriteIds}
              recentIds={recentIds}
              productsById={byId}
              productsLoading={products.isPending}
              localPendingFavorites={localPendingFavorites}
              localPendingRecent={localPendingRecent}
              priceTargetsCount={tools.state.priceTargets.length}
              reachedTargetsCount={reachedTargetsCount}
              savedCouponsCount={tools.state.savedCouponIds.length}
              customListsCount={tools.state.customLists.length}
              onNavigate={handleSelectSection}
            />,
          )
        : null}

      {activeSection === "favoritos"
        ? renderSavedDataBoundary(
            <AccountSavedSection
              kind="favorites"
              ids={favoriteIds}
              productsById={byId}
              productsLoading={products.isPending}
              localPendingCount={localPendingFavorites}
              isMutating={mutation.isPending}
              isImporting={isImporting}
              isClearing={isClearingFavorites}
              pendingItemId={pendingItemId}
              priceTargetsByProductId={priceTargetsByProductId}
              listCountByProductId={listCountByProductId}
              onImport={() => mutation.mutate({ kind: "import" })}
              onClear={() => mutation.mutate({ kind: "clear", list: "favorites" })}
              onRemoveFavorite={(id) => mutation.mutate({ kind: "favorite", id, saved: false })}
              onOpenPriceTarget={setPriceTargetProduct}
              onOpenAddToList={setAddToListProduct}
            />,
          )
        : null}

      {activeSection === "historico"
        ? renderSavedDataBoundary(
            <AccountSavedSection
              kind="recent"
              ids={recentIds}
              favoriteIdSet={favoriteIdSet}
              productsById={byId}
              productsLoading={products.isPending}
              localPendingCount={localPendingRecent}
              isMutating={mutation.isPending}
              isImporting={isImportingRecent}
              isClearing={isClearingRecent}
              pendingItemId={pendingItemId}
              priceTargetsByProductId={priceTargetsByProductId}
              listCountByProductId={listCountByProductId}
              onImport={() => mutation.mutate({ kind: "importRecent" })}
              onClear={() => mutation.mutate({ kind: "clear", list: "recent" })}
              onToggleFavorite={(id, nextSaved) =>
                mutation.mutate({ kind: "favorite", id, saved: nextSaved })
              }
              onOpenPriceTarget={setPriceTargetProduct}
              onOpenAddToList={setAddToListProduct}
            />,
          )
        : null}

      {activeSection === "alertas" ? (
        <AccountPriceTargetsSection
          targets={tools.state.priceTargets}
          candidateProducts={candidateProducts}
          productsById={byId}
          onUpsertTarget={tools.upsertPriceTarget}
          onRemoveTarget={tools.removePriceTarget}
          onClearTargets={tools.clearPriceTargets}
          onEditTarget={setPriceTargetProduct}
        />
      ) : null}

      {activeSection === "cupons" ? (
        <AccountSavedCouponsSection
          savedCouponIds={tools.state.savedCouponIds}
          onToggleSavedCoupon={tools.toggleSavedCoupon}
          onClearSavedCoupons={tools.clearSavedCoupons}
        />
      ) : null}

      {activeSection === "listas" ? (
        <AccountListsInterestsSection
          lists={tools.state.customLists}
          interestCategoryIds={tools.state.interestCategoryIds}
          candidateProducts={candidateProducts}
          productsById={byId}
          onCreateList={tools.createList}
          onRenameList={tools.renameList}
          onDeleteList={tools.deleteList}
          onToggleProductInList={tools.toggleProductInList}
          onToggleCategoryInterest={tools.toggleCategoryInterest}
          onClearCategoryInterests={tools.clearCategoryInterests}
        />
      ) : null}

      {activeSection === "perfil" ? (
        <AccountProfileSection
          userId={user.id}
          email={user.email}
          fullName={displayName}
          isProfileLoading={profile.isPending}
          profileError={profile.error}
          isRefetchingProfile={profile.isFetching}
          onRetryProfile={() => void profile.refetch()}
          isLoggingOut={isLoggingOut}
          isMutating={mutation.isPending}
          onLogout={() => mutation.mutate({ kind: "logout" })}
        />
      ) : null}

      {activeSection === "privacidade" ? (
        <AccountPrivacySection
          localToolsCount={localToolsCount}
          onResetLocalTools={tools.resetAllLocalTools}
        />
      ) : null}

      {/* Modais rápidos compartilhados por Favoritos, Histórico e Metas */}
      <PriceTargetDialog
        product={priceTargetProduct}
        currentTargetPrice={
          priceTargetProduct ? priceTargetsByProductId.get(priceTargetProduct.id) : undefined
        }
        open={Boolean(priceTargetProduct)}
        onOpenChange={(open) => {
          if (!open) setPriceTargetProduct(null);
        }}
        onSave={tools.upsertPriceTarget}
        onRemove={tools.removePriceTarget}
      />

      <AddToListDialog
        product={addToListProduct}
        lists={tools.state.customLists}
        open={Boolean(addToListProduct)}
        onOpenChange={(open) => {
          if (!open) setAddToListProduct(null);
        }}
        onToggleProduct={tools.toggleProductInList}
        onCreateList={tools.createList}
      />
    </AccountPanelShell>
  );
}

function Retry({
  error,
  retry,
  isFetching,
}: {
  readonly error: Error;
  readonly retry: () => void;
  readonly isFetching: boolean;
}) {
  return (
    <div role="alert" className="sol-card border border-destructive/25 p-6">
      <p className="text-sm font-medium text-destructive">{error.message}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          className="sol-pill-ghost text-sm"
          onClick={retry}
          disabled={isFetching}
          aria-busy={isFetching}
        >
          {isFetching ? "Tentando novamente…" : "Tentar novamente"}
        </button>
        <a className="sol-pill-ghost text-sm" href="/entrar">
          Entrar novamente
        </a>
      </div>
    </div>
  );
}
