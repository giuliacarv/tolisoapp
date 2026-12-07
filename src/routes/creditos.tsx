import { createFileRoute, redirect } from "@tanstack/react-router";

/** Créditos não são uma funcionalidade pública disponível no momento. */
export const Route = createFileRoute("/creditos")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
