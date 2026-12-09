import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { Shell, SolPageHero, SolPageShell, SolSection } from "@/components/home3/shell";

import { SITE_URL } from "@/config/site";

export const Route = createFileRoute("/contato")({
  head: () => {
    const title = "Contato | pescapromo.com";
    const description =
      "Consulte a Central de ajuda enquanto nosso atendimento ainda não está disponível.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `${SITE_URL}/contato` },
        { property: "og:image", content: `${SITE_URL}/og-descontai.jpg` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: `${SITE_URL}/og-descontai.jpg` },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/contato` }],
    };
  },
  component: ContactPage,
});

function ContactPage() {
  return (
    <SolPageShell>
      <SolPageHero
        eyebrow="Contato"
        title="Nosso atendimento ainda não está disponível por aqui."
        description="Enquanto preparamos o canal de atendimento, consulte a Central de ajuda para tirar dúvidas sobre o pescapromo.com."
      />

      <SolSection className="pt-4">
        <Shell>
          <div className="sol-band relative isolate grid gap-8 overflow-hidden rounded-[1.75rem] p-[clamp(1.5rem,5vw,3.5rem)] sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.55fr)] sm:items-center">
            <div className="relative z-10 max-w-2xl">
              <h2 className="max-w-[18ch] text-[clamp(1.8rem,4vw,3rem)] font-bold tracking-[-0.035em] text-white">
                Encontre sua resposta.
              </h2>
              <p className="mt-4 max-w-[52ch] text-sm leading-relaxed text-white/75 sm:text-base">
                Consulte as perguntas frequentes sobre ofertas, cupons, sua conta e compras nas
                lojas.
              </p>
              <Link to="/ajuda" className="sol-pill mt-7 text-sm">
                Ver perguntas frequentes
                <ArrowRight className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
              </Link>
            </div>
            <div aria-hidden className="relative mx-auto aspect-square w-full max-w-[14rem]">
              <div className="absolute inset-0 rounded-full border border-white/10" />
              <div className="absolute inset-[13%] rounded-full border border-white/15" />
              <div className="absolute inset-[26%] rounded-full bg-primary/90" />
              <div className="absolute inset-[39%] rounded-full border border-white/65" />
            </div>
          </div>
        </Shell>
      </SolSection>
    </SolPageShell>
  );
}
