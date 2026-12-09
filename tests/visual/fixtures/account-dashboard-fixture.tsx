import { createRoot } from "react-dom/client";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { useState } from "react";

import { AccountOverviewSection } from "@/components/account/account-overview-section";
import { AccountPanelShell } from "@/components/account/account-panel-shell";
import type { AccountSectionId } from "@/domain/account-dashboard";
import type { Product } from "@/types";

import "../../../src/styles.css";

const EMPTY_IDS: readonly string[] = [];
const EMPTY_PRODUCTS: ReadonlyMap<string, Product> = new Map();

export function AccountDashboardFixture() {
  const [activeSection, setActiveSection] = useState<AccountSectionId>("visao-geral");

  return (
    <AccountPanelShell
      fullName="Pessoa de teste"
      email="pessoa.de.teste@example.invalid"
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      favoritesCount={0}
      recentCount={0}
      priceTargetsCount={0}
      savedCouponsCount={0}
      customListsCount={0}
      isLoggingOut={false}
      isMutating={false}
      onLogout={() => undefined}
    >
      <AccountOverviewSection
        favoriteIds={EMPTY_IDS}
        recentIds={EMPTY_IDS}
        productsById={EMPTY_PRODUCTS}
        productsLoading={false}
        localPendingFavorites={0}
        localPendingRecent={0}
        priceTargetsCount={0}
        reachedTargetsCount={0}
        savedCouponsCount={0}
        customListsCount={0}
        onNavigate={setActiveSection}
      />
    </AccountPanelShell>
  );
}

const rootRoute = createRootRoute();
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: AccountDashboardFixture,
});
const offersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ofertas",
  component: () => null,
});
const helpRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ajuda",
  component: () => null,
});
const router = createRouter({
  routeTree: rootRoute.addChildren([indexRoute, offersRoute, helpRoute]),
  history: createMemoryHistory({ initialEntries: ["/"] }),
});

const mountNode = document.getElementById("root");
if (!mountNode) throw new Error("Fixture da conta sem elemento raiz.");

const rootContainer = mountNode as HTMLDivElement & {
  __pescaofertaAccountFixtureRoot?: ReturnType<typeof createRoot>;
};
const root = rootContainer.__pescaofertaAccountFixtureRoot ?? createRoot(rootContainer);
rootContainer.__pescaofertaAccountFixtureRoot = root;
root.render(<RouterProvider router={router} />);
