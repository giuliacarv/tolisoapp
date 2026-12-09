import { createFileRoute } from "@tanstack/react-router";

import { Homepage3View } from "@/components/home3/homepage3-view";

import { SITE_URL } from "@/config/site";
const TITLE = "pescapromo.com | Pesquisa de produtos";
const DESCRIPTION = "Pesquise produtos e consulte preços e condições diretamente nas lojas.";
const OG_IMAGE = `${SITE_URL}/og-descontai.jpg`;
const STRUCTURED_DATA = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "pescapromo.com",
  url: `${SITE_URL}/`,
  description: DESCRIPTION,
  inLanguage: "pt-BR",
});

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
      { property: "og:image:alt", content: "pescapromo.com — pesquisa de produtos nas lojas" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: OG_IMAGE },
      {
        name: "twitter:image:alt",
        content: "pescapromo.com — pesquisa de produtos nas lojas",
      },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/` }],
  }),
  component: Index,
});

// O JSON-LD fica no corpo, não no <head>: a hospedagem injeta texto no <head>, e o
// React perderia a hidratação ao procurar ali um <script> inline.
function Index() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: STRUCTURED_DATA }} />
      <Homepage3View />
    </>
  );
}
