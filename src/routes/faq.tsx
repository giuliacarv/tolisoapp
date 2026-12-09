import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * Atalho amigável `/faq` para a Central de Ajuda canônica (`/ajuda`).
 * Evita 404 para quem acessa `/faq` diretamente sem duplicar a superfície.
 */
export const Route = createFileRoute("/faq")({
  beforeLoad: () => {
    throw redirect({ to: "/ajuda", statusCode: 301 });
  },
  component: () => null,
});
