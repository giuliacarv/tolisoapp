import { createFileRoute } from "@tanstack/react-router";

import { Homepage3View } from "@/components/home3/homepage3-view";
import { SITE_NAME } from "@/config/site";
import { buildHomeStructuredData, buildPageHead } from "@/lib/seo";

const TITLE = `${SITE_NAME} | Ofertas, Descontos e Cupons Online de Verdade`;
const DESCRIPTION =
  "Desconto de verdade, sem história de pescador. Encontre ofertas, promoções e cupons de lojas online por categoria e confira condições antes de comprar.";
const SHARE_TITLE = `${SITE_NAME} | Desconto de verdade. Sem história de pescador.`;
const SHARE_DESCRIPTION =
  "Ofertas, promoções e cupons de lojas online para você decidir melhor e não pagar preço cheio.";
const STRUCTURED_DATA = buildHomeStructuredData(TITLE, DESCRIPTION);

export const Route = createFileRoute("/")({
  head: () =>
    buildPageHead({
      title: TITLE,
      description: DESCRIPTION,
      path: "/",
      ogType: "website",
      shareTitle: SHARE_TITLE,
      shareDescription: SHARE_DESCRIPTION,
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
