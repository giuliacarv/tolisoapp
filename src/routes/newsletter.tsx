import { createFileRoute, notFound } from "@tanstack/react-router";

import { Shell, SolPageHero, SolPageShell, SolSection } from "@/components/home3/shell";
import { NewsletterForm } from "@/components/newsletter/newsletter-form";
import { SITE_NAME, SITE_URL } from "@/config/site";
import { NEWSLETTER_ENABLED } from "@/domain/newsletter";

export const Route = createFileRoute("/newsletter")({
  beforeLoad: () => {
    if (!NEWSLETTER_ENABLED) throw notFound();
  },
  head: () => {
    const title = `Newsletter | ${SITE_NAME}`;
    const description = `Receba no seu e-mail ofertas e cupons selecionados pela equipe ${SITE_NAME}.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `${SITE_URL}/newsletter` },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/newsletter` }],
    };
  },
  component: NewsletterPage,
});

function NewsletterPage() {
  return (
    <SolPageShell>
      <SolPageHero
        eyebrow="Newsletter"
        title="Os achados chegam no seu e-mail."
        description={`Cadastre seu e-mail para receber ofertas e cupons selecionados pela equipe ${SITE_NAME}. É grátis e você pode sair quando quiser.`}
      />
      <SolSection className="pt-4">
        <Shell>
          <div className="mx-auto max-w-xl rounded-[1.75rem] border border-border bg-card p-[clamp(1.25rem,4vw,2.5rem)]">
            <NewsletterForm source="pagina-newsletter" />
          </div>
        </Shell>
      </SolSection>
    </SolPageShell>
  );
}
