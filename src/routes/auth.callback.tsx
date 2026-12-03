import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/auth/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const recovery =
          url.searchParams.get("type") === "recovery" ||
          url.searchParams.get("next") === "/redefinir-senha";
        const hasLegacyToken = url.searchParams.has("code") || url.searchParams.has("token_hash");
        const destination = recovery
          ? "/recuperar-senha?sessionExpired=1"
          : hasLegacyToken
            ? "/confirmar-email"
            : "/entrar?authError=1";
        return new Response(null, {
          status: 303,
          headers: {
            Location: destination,
            "Cache-Control": "private, no-store",
            "Referrer-Policy": "no-referrer",
          },
        });
      },
    },
  },
});
