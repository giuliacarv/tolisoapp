import { HOW_IT_WORKS_STEPS } from "@/data/how-it-works";
import { useResource } from "@/hooks/use-async-resource";
import { productQueries } from "@/services";
import { hasLiveCatalog } from "@/services/live-catalog-source";

import { Shell, SolHeading, SolSection } from "./shell";

/** Passo a passo em três colunas numeradas com trilho laranja. */
export function SolSteps() {
  const products = useResource(productQueries.list({ sort: "discount" }));
  const ready = hasLiveCatalog() && products.status === "success" && (products.data?.length ?? 0) > 0;
  const steps = ready ? HOW_IT_WORKS_STEPS.map((step, index) => ({
    ...step,
    ...[
      { title: "A gente garimpa", description: "Procuramos ofertas em diferentes lojas.", highlight: "Confira a data e as condições das ofertas publicadas." },
      { title: "Você escolhe", description: "Confira os preços, descontos e condições das oportunidades.", highlight: "Consulte o preço e o frete diretamente na loja." },
      { title: "Seu bolso agradece", description: "Aproveite o que vale a pena diretamente na loja responsável.", highlight: "A compra, o pagamento e a entrega são responsabilidade da loja." },
    ][index],
  })) : HOW_IT_WORKS_STEPS;
  return (
    <SolSection id="sol-como-funciona">
      <Shell>
        <SolHeading
          align="center"
          eyebrow="Como funciona"
          title={ready ? "Você já trabalhou para ganhar seu dinheiro. Deixa o garimpo com a gente." : "Pesquisar antes de comprar ficou mais simples."}
          description="Você já trabalhou para ganhar seu dinheiro. Confira as condições antes de decidir se vale a pena comprar."
          className="text-center"
        />

        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <li
                key={step.id}
                className="sol-card sol-card-hover relative flex flex-col gap-4 p-7"
              >
                <span className="absolute -top-5 left-7 grid h-10 w-10 place-items-center rounded-2xl bg-ink text-sm font-extrabold text-white">
                  {index + 1}
                </span>
                <span className="mt-3 grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" strokeWidth={2.2} aria-hidden />
                </span>
                <h3 className="text-lg font-extrabold tracking-[-0.02em] text-foreground">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                <p className="mt-auto rounded-2xl bg-secondary px-4 py-3 text-xs font-semibold text-foreground">
                  {step.highlight}
                </p>
              </li>
            );
          })}
        </ol>
      </Shell>
    </SolSection>
  );
}
