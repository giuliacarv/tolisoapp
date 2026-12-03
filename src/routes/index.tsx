import { createFileRoute } from "@tanstack/react-router";

import { Homepage3View } from "@/components/home3/homepage3-view";

import { SITE_URL } from "@/config/site";
const TITLE = "Tô Liso | Ofertas e pesquisa de produtos";
const DESCRIPTION =
  "Antes de pagar caro, passe no Tô Liso. Pesquise produtos e confira preços e condições diretamente nas lojas.";
const OG_IMAGE = `${SITE_URL}/og-descontai.jpg`;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: `${SITE_URL}/` },
      // WhatsApp/Facebook: imagem absoluta, 1200x630 (1.91:1), com tipo e alt declarados.
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:secure_url", content: OG_IMAGE },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      {
        property: "og:image:alt",
        content: "Tô Liso — Ofertas e pesquisa de produtos",
      },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: OG_IMAGE },
      {
        name: "twitter:image:alt",
        content: "Tô Liso — Ofertas e pesquisa de produtos",
      },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/` }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Tô Liso",
          url: `${SITE_URL}/`,
          description: DESCRIPTION,
          inLanguage: "pt-BR",
        }),
      },
    ],
  }),
  component: Index,
});

function Index() {
  return <Homepage3View />;
}
