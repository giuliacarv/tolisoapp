import { createFileRoute, redirect } from "@tanstack/react-router";

/** Créditos são apresentados na home e na conta; redireciona permanentemente sem duplicar rota. */
export const Route = createFileRoute("/creditos")({
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 301 });
  },
});
