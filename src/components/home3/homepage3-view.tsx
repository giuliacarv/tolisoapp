import { useState } from "react";
import { useResource } from "@/hooks/use-async-resource";
import { productQueries } from "@/services";
import { hasLiveCatalog } from "@/services/live-catalog-source";
import { Shell } from "./shell";

import { SolHeader } from "./sol-header";
import { SolHero } from "./sol-hero";
import { SolTicker } from "./sol-ticker";
import { SolDiscovery } from "./sol-discovery";
import { SolOffers } from "./sol-offers";
import { SolCoupons } from "./sol-coupons";
import { SolSteps } from "./sol-steps";
import { SolCredits } from "./sol-credits";
import { SolTrust } from "./sol-trust";
import { SolFooter } from "./sol-footer";

/**
 * Home principal do EconomizAI — tema escopado "Solaris".
 * Linguagem visual: fundo lavanda claro, laranja de ação, tinta marinho,
 * cartões brancos de raio muito grande. Exibe ofertas, cupons, categorias e
 * o sistema de créditos da aplicação.
 */
export function Homepage3View() {
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const products = useResource(productQueries.list({ sort: "discount" }));
  const ready = hasLiveCatalog() && products.status === "success" && (products.data?.length ?? 0) > 0;

  return (
    <div className="theme-solaris min-h-dvh bg-background text-foreground">
      <a
        href="#sol-conteudo"
        className="sr-only rounded-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground focus-visible:not-sr-only focus-visible:absolute focus-visible:left-4 focus-visible:top-4 focus-visible:z-[100]"
      >
        Pular para o conteúdo principal
      </a>

      <SolHeader />

      <main id="sol-conteudo" tabIndex={-1}>
        <SolHero />
        <section aria-label="Vantagens do Tô Liso" className="py-6">
          <Shell>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ...(ready ? [{ title: "Descontos para o seu bolso", text: "Confira as ofertas e condições publicadas." }] : []),
                { title: "Pesquise direto nas lojas", text: "Confira preço, frete e condições antes de comprar." },
                { title: "Sem cadastro obrigatório", text: "Explore a pesquisa pública à vontade." },
                { title: "Compre direto na loja", text: "A compra acontece na loja responsável." },
              ].map((benefit) => (
                <li key={benefit.title} className="sol-card p-4">
                  <p className="font-extrabold text-foreground">{benefit.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{benefit.text}</p>
                </li>
              ))}
            </ul>
          </Shell>
        </section>
        <SolTicker />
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
        <SolCredits />
        <section className="sol-band py-12 text-center" aria-labelledby="sol-encerramento">
          <div className="mx-auto max-w-3xl px-6">
            <h2 id="sol-encerramento" className="text-3xl font-extrabold text-white">
              Da próxima vez que for comprar alguma coisa, lembra da gente.
            </h2>
            <p className="mt-4 text-white">
              Seu dinheiro deu trabalho para entrar. Vale a pena pensar antes de deixar ele sair.
            </p>
            <a href="#sol-busca" className="sol-pill-ink mt-6 inline-flex text-sm">
              {ready ? "Encontrar meu próximo achado" : "Pesquisar produtos"}
            </a>
            <p className="mt-6 font-bold text-white">TÔ LISO. — Desconto pra não ficar mais liso.</p>
          </div>
        </section>
      </main>

      <SolFooter />
    </div>
  );
}
