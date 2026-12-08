import { useState } from "react";

import { SolHero } from "./sol-hero";
import { SolDiscovery } from "./sol-discovery";
import { SolOffers } from "./sol-offers";
import { SolCoupons } from "./sol-coupons";
import { SolSteps } from "./sol-steps";
import { SolTrust } from "./sol-trust";
import { SolFooter } from "./sol-footer";
import { useSolReveal } from "@/hooks/use-sol-reveal";

/**
 * Home principal do Tô Liso — tema escopado "Solaris".
 * Linguagem visual: papel quente, tinta navy, tipografia editorial e laranja de ação.
 * Exibe busca, ofertas e cupons publicados.
 */
export function Homepage3View() {
  useSolReveal();

  const [term, setTerm] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  return (
    <div className="theme-solaris min-h-[calc(100dvh-var(--site-header-height)-var(--site-mobile-nav-height)-env(safe-area-inset-bottom))] bg-background text-foreground">
      <main id="sol-conteudo" tabIndex={-1}>
        <SolHero />
        <SolDiscovery
          term={term}
          onTermChange={setTerm}
          activeCategory={category}
          onCategoryChange={setCategory}
        />
        <SolOffers
          term={term}
          categoryLabel={category}
          onClearFilters={() => {
            setTerm("");
            setCategory(null);
          }}
        />
        <SolCoupons />
        <SolSteps />
        <SolTrust />
      </main>

      <SolFooter />
    </div>
  );
}
