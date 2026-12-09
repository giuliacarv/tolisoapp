import { createFileRoute } from "@tanstack/react-router";
import { ACCOUNT_TERMS_VERSION, accountActivation, safeAccountReturn } from "@/domain/account";

function callbackRedirect(location: string) {
  return new Response(null, {
    status: 303,
    headers: {
      Location: location,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export const Route = createFileRoute("/auth/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        if (url.searchParams.get("admin_login") === "1") {
          const code = url.searchParams.get("code");
          if (url.searchParams.has("error") || !code) {
            return callbackRedirect("/admin/login?authError=1");
          }

          try {
            const { verifyAdminLoginCallbackOp } = await import("@/services/admin-auth.server");
            const result = await verifyAdminLoginCallbackOp(code);
            if (!result.ok) {
              return callbackRedirect(
                result.reason === "forbidden"
                  ? "/admin/login?authError=forbidden"
                  : "/admin/login?authError=1",
              );
            }
            return callbackRedirect("/admin");
          } catch {
            return callbackRedirect("/admin/login?authError=1");
          }
        }

        if (url.searchParams.get("oauth") === "google") {
          const source = url.searchParams.get("source") === "signup" ? "signup" : "signin";
          const failureDestination =
            source === "signup" ? "/criar-conta?oauthError=1" : "/entrar?oauthError=1";
          const code = url.searchParams.get("code");

          try {
            const {
              accountClient,
              accountAdminClient,
              sendActivationLink,
              clearGoogleOAuthTermsAcceptance,
              readGoogleOAuthTermsAcceptance,
            } = await import("@/services/account.server");
            const acceptedAt = readGoogleOAuthTermsAcceptance();
            clearGoogleOAuthTermsAcceptance();

            if (url.searchParams.has("error") || !code || (source === "signup" && !acceptedAt)) {
              return callbackRedirect(failureDestination);
            }

            const client = accountClient();
            const { data, error } = await client.auth.exchangeCodeForSession(code);
            if (error || !data.session || !data.user) {
              return callbackRedirect(failureDestination);
            }

            const existingConsent = typeof data.user.user_metadata.terms_accepted_at === "string";
            const hasPasswordIdentity = data.user.identities?.some(
              ({ provider }) => provider === "email",
            );
            if (hasPasswordIdentity && accountActivation(data.user)?.pending) {
              await client.auth.signOut({ scope: "local" });
              return callbackRedirect("/entrar?activateWithPassword=1");
            }
            if (!existingConsent && !hasPasswordIdentity) {
              if (source === "signin") {
                await client.auth.signOut({ scope: "local" });
                return callbackRedirect("/criar-conta?googleSignup=1");
              }
              const { error: consentError } = await accountAdminClient().auth.admin.updateUserById(
                data.user.id,
                {
                  app_metadata: { activation_required: true, activation_started_at: acceptedAt },
                  user_metadata: {
                    terms_version: ACCOUNT_TERMS_VERSION,
                    terms_accepted_at: acceptedAt,
                  },
                },
              );
              if (consentError) {
                await client.auth.signOut({ scope: "local" });
                return callbackRedirect(failureDestination);
              }
              if (data.user.email) await sendActivationLink(data.user.email).catch(() => undefined);
            }

            return callbackRedirect(safeAccountReturn(url.searchParams.get("next")));
          } catch {
            return callbackRedirect(failureDestination);
          }
        }

        const recovery =
          url.searchParams.get("type") === "recovery" ||
          url.searchParams.get("next") === "/redefinir-senha";
        const emailChange = url.searchParams.get("type") === "email_change";
        const hasLegacyToken = url.searchParams.has("code") || url.searchParams.has("token_hash");
        const requestedNext = url.searchParams.get("next");
        const safeNext = requestedNext ? safeAccountReturn(requestedNext) : undefined;
        const destination = recovery
          ? "/recuperar-senha?sessionExpired=1"
          : emailChange
            ? (safeNext ?? "/minha-conta#perfil")
            : hasLegacyToken
              ? "/confirmar-email"
              : (safeNext ?? "/entrar?authError=1");
        return callbackRedirect(destination);
      },
    },
  },
});
