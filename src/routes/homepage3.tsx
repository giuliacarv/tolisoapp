import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * Alias histórico da prévia Solaris.
 * Redireciona para `/` (que já renderiza a home Solaris) para evitar conteúdo duplicado.
 */
export const Route = createFileRoute("/homepage3")({
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 301 });
  },
  component: () => null,
});
