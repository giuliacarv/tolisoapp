import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * Rota legada da antiga prévia Obsidian.
 * Redireciona para a home principal Solaris (`/`) para preservar links antigos
 * sem manter temas alternativos ativos.
 */
export const Route = createFileRoute("/homepage2")({
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 301 });
  },
  component: () => null,
});
