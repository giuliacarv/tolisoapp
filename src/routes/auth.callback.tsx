import { createFileRoute } from "@tanstack/react-router";
import { accountClient } from "@/services/account.server";
import { safeAccountReturn } from "@/domain/account";

export const Route = createFileRoute("/auth/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const code = url.searchParams.get("code");
        const tokenHash = url.searchParams.get("token_hash");
        const type = url.searchParams.get("type");
        let destination = "/entrar?authError=1";
        try {
          const client = accountClient();
          const result = code
            ? await client.auth.exchangeCodeForSession(code)
            : tokenHash && (type === "signup" || type === "recovery" || type === "email")
              ? await client.auth.verifyOtp({ token_hash: tokenHash, type })
              : null;
          if (result && !result.error)
            destination = safeAccountReturn(url.searchParams.get("next"));
        } catch {
          destination = "/entrar?authError=1";
        }
        return new Response(null, {
          status: 303,
          headers: { Location: destination, "Cache-Control": "private, no-store" },
        });
      },
    },
  },
});
