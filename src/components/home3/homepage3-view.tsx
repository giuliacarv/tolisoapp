import { useState } from "react";

import { SolHeader } from "./sol-header";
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
    <div className="theme-solaris min-h-dvh bg-background text-foreground">
      <a
        href="#sol-conteudo"
        tabIndex={0}
        className="fixed left-4 top-4 z-[100] -translate-y-[200%] rounded-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground focus-visible:translate-y-0"
      >
        Pular para o conteúdo principal
      </a>

      <SolHeader />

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
