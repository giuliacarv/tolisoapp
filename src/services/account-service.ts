import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  emailSchema,
  emailChangeSchema,
  loginSchema,
  registrationSchema,
  accountActivation,
  emailLinkTokenSchema,
  whatsappSchema,
  resetPasswordSchema,
  changePasswordSchema,
  accountDeletionSchema,
  mfaFactorCodeSchema,
  signOutScopeSchema,
  productIdSchema,
  profileSchema,
  safeAccountReturn,
  ACCOUNT_TERMS_VERSION,
} from "@/domain/account";
import {
  accountClient,
  accountAdminClient,
  temporaryAccountClient,
  accountConfiguration,
  accountCallback,
  accountEmailLink,
  sendActivationLink,
  reserveConsumerSignup,
  googleAccountCallback,
  setGoogleOAuthTermsAcceptance,
  requireAccount,
  checkAccountError,
} from "./account.server";
import { isAllowedAdminEmail } from "@/config/admin-identity";

async function assertAccountCanBeDeleted(
  admin: ReturnType<typeof accountAdminClient>,
  user: { id: string; email?: string | null },
) {
  if (isAllowedAdminEmail(user.email)) {
    throw new Error(
      "Esta conta tem acesso administrativo e não pode ser excluída por este fluxo. Transfira o acesso administrativo antes de encerrá-la.",
    );
  }

  let operatorFound = false;
  try {
    const { data, error } = await admin
      .from("catalog_operators")
      .select("user_id")
      .eq("user_id", user.id)
      .eq("active", true)
      .maybeSingle();
    if (error) throw error;
    operatorFound = Boolean(data);
  } catch {
    throw new Error(
      "Não foi possível confirmar se esta conta tem acesso administrativo. A exclusão não foi realizada.",
    );
  }

  if (operatorFound) {
    throw new Error(
      "Esta conta tem acesso administrativo e não pode ser excluída por este fluxo. Transfira o acesso administrativo antes de encerrá-la.",
    );
  }
}

async function readMfaRequirement(client: ReturnType<typeof accountClient>) {
  const { data, error } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error)
    throw new Error("Não foi possível validar a segurança da sua sessão. Tente novamente.");
  if (data.nextLevel !== "aal2" || data.currentLevel === "aal2")
    return { required: false, factorId: null as string | null };

  const { data: factors, error: factorsError } = await client.auth.mfa.listFactors();
  if (factorsError)
    throw new Error("Não foi possível localizar o segundo fator desta conta. Tente novamente.");
  const factor = [...factors.totp, ...factors.phone].find(
    (candidate) => candidate.status === "verified",
  );
  if (!factor)
    throw new Error("Não foi possível localizar o segundo fator necessário para esta conta.");
  return { required: true, factorId: factor.id };
}

async function listVerifiedMfaFactor(client: ReturnType<typeof accountClient>, factorId: string) {
  const { data, error } = await client.auth.mfa.listFactors();
  if (error) throw new Error("Não foi possível validar o segundo fator. Tente novamente.");
  const factor = [...data.totp, ...data.phone].find(
    (candidate) => candidate.id === factorId && candidate.status === "verified",
  );
  if (!factor) throw new Error("O segundo fator não pertence a esta conta ou não está ativo.");
  return factor;
}

async function completeMfaChallenge(
  client: ReturnType<typeof accountClient>,
  factorId: string,
  code: string,
) {
  const factor = await listVerifiedMfaFactor(client, factorId);
  const { data: challenge, error: challengeError } = await client.auth.mfa.challenge({
    factorId: factor.id,
  });
  if (challengeError || !challenge?.id)
    throw new Error("Não foi possível iniciar a verificação em duas etapas. Tente novamente.");
  const { error: verifyError } = await client.auth.mfa.verify({
    factorId: factor.id,
    challengeId: challenge.id,
    code,
  });
  if (verifyError) throw new Error("Código de verificação inválido ou expirado.");
}

export const getAccount = createServerFn({ method: "GET" }).handler(async () => {
  const config = accountConfiguration();
  if (config.kind === "missing")
    return { configured: false, user: null, mfaRequired: false, mfaFactorId: null };
  if (config.kind === "incomplete")
    throw new Error("Configuração incompleta: informe a URL e a chave pública do Supabase.");
  if (config.kind === "invalid_url")
    throw new Error("A URL do Supabase é inválida ou não usa HTTPS.");
  const client = accountClient();
  const { data, error } = await client.auth.getUser();
  if (error && error.name !== "AuthSessionMissingError") {
    if (!error.status || error.status >= 500)
      throw new Error("O serviço de contas está temporariamente indisponível.");
  }
  const mfa = data.user ? await readMfaRequirement(client) : { required: false, factorId: null };
  return {
    configured: true,
    user: data.user
      ? {
          id: data.user.id,
          email: data.user.email ?? "",
          name: String(data.user.user_metadata.full_name ?? ""),
          activation: accountActivation(data.user),
        }
      : null,
    mfaRequired: mfa.required,
    mfaFactorId: mfa.factorId,
  };
});

export const signIn = createServerFn({ method: "POST" })
  .validator(loginSchema)
  .handler(async ({ data }) => {
    const client = accountClient();
    const { error } = await client.auth.signInWithPassword(data);
    if (error)
      throw new Error(
        error.code === "email_not_confirmed"
          ? "Seu cadastro anterior ainda precisa de confirmação. Solicite um link de confirmação."
          : "Não foi possível entrar. Confira e-mail e senha e tente novamente.",
      );
    const mfa = await readMfaRequirement(client);
    return { ok: true, mfaRequired: mfa.required, factorId: mfa.factorId };
  });

export const getMfaStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { client } = await requireAccount({ allowMfaPending: true });
  const { data, error } = await client.auth.mfa.listFactors();
  if (error) throw new Error("Não foi possível carregar a verificação em duas etapas.");
  const factor = [...data.totp, ...data.phone].find((candidate) => candidate.status === "verified");
  const mfa = await readMfaRequirement(client);
  return {
    enabled: Boolean(factor),
    factorId: factor?.id ?? null,
    requiresChallenge: mfa.required,
  };
});

export const beginMfaEnrollment = createServerFn({ method: "POST" }).handler(async () => {
  const { client } = await requireAccount();
  const { data: factors, error: factorsError } = await client.auth.mfa.listFactors();
  if (factorsError) throw new Error("Não foi possível preparar a verificação em duas etapas.");
  if ([...factors.totp, ...factors.phone].some((factor) => factor.status === "verified"))
    throw new Error("A verificação em duas etapas já está ativa nesta conta.");

  for (const factor of factors.all.filter(
    (candidate) => candidate.factor_type === "totp" && candidate.status === "unverified",
  )) {
    const { error } = await client.auth.mfa.unenroll({ factorId: factor.id });
    if (error) throw new Error("Não foi possível reiniciar a configuração do autenticador.");
  }

  const { data, error } = await client.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "PescaOferta",
  });
  if (error || !data?.totp?.qr_code || !data.totp.secret)
    throw new Error("Não foi possível iniciar a configuração do autenticador.");
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
});

export const verifyMfaEnrollment = createServerFn({ method: "POST" })
  .validator(mfaFactorCodeSchema)
  .handler(async ({ data }) => {
    const { client } = await requireAccount();
    const { data: factors, error } = await client.auth.mfa.listFactors();
    if (error) throw new Error("Não foi possível validar o autenticador.");
    const factor = factors.all.find(
      (candidate) =>
        candidate.id === data.factorId &&
        candidate.factor_type === "totp" &&
        candidate.status === "unverified",
    );
    if (!factor) throw new Error("A configuração expirou. Inicie novamente.");
    const { data: challenge, error: challengeError } = await client.auth.mfa.challenge({
      factorId: factor.id,
    });
    if (challengeError || !challenge?.id)
      throw new Error("Não foi possível iniciar a verificação. Tente novamente.");
    const { error: verifyError } = await client.auth.mfa.verify({
      factorId: factor.id,
      challengeId: challenge.id,
      code: data.code,
    });
    if (verifyError) throw new Error("Código inválido ou expirado. Confira o autenticador.");
    return { ok: true };
  });

export const verifyMfaChallenge = createServerFn({ method: "POST" })
  .validator(mfaFactorCodeSchema)
  .handler(async ({ data }) => {
    const { client } = await requireAccount({ allowMfaPending: true });
    await completeMfaChallenge(client, data.factorId, data.code);
    return { ok: true };
  });

export const disableMfa = createServerFn({ method: "POST" })
  .validator(mfaFactorCodeSchema)
  .handler(async ({ data }) => {
    const { client } = await requireAccount({ allowMfaPending: true });
    await completeMfaChallenge(client, data.factorId, data.code);
    const { error } = await client.auth.mfa.unenroll({ factorId: data.factorId });
    if (error) throw new Error("Não foi possível desativar a verificação em duas etapas.");
    return { ok: true };
  });

export const startGoogleOAuth = createServerFn({ method: "POST" })
  .validator(
    z.discriminatedUnion("source", [
      z.object({ next: z.string().max(2048).optional(), source: z.literal("signin") }),
      z.object({
        next: z.string().max(2048).optional(),
        source: z.literal("signup"),
        acceptedTerms: z.literal(true),
      }),
    ]),
  )
  .handler(async ({ data }) => {
    const { data: oauth, error } = await accountClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: googleAccountCallback(safeAccountReturn(data.next), data.source),
        skipBrowserRedirect: true,
      },
    });
    if (error || !oauth.url)
      throw new Error("Não foi possível iniciar o acesso com o Google. Tente novamente.");

    if (data.source === "signup") setGoogleOAuthTermsAcceptance(new Date().toISOString());
    return { url: oauth.url };
  });

export const signUp = createServerFn({ method: "POST" })
  .validator(registrationSchema)
  .handler(async ({ data }) => {
    const unavailable =
      "Não foi possível concluir o cadastro. Tente entrar ou recuperar sua senha se já possui uma conta.";
    if (isAllowedAdminEmail(data.email)) throw new Error(unavailable);
    const admin = accountAdminClient();
    await reserveConsumerSignup(admin);
    const { error } = await admin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      app_metadata: { activation_required: true },
      user_metadata: {
        full_name: data.fullName,
        terms_version: ACCOUNT_TERMS_VERSION,
        terms_accepted_at: new Date().toISOString(),
      },
    });
    if (error) throw new Error(unavailable);

    const { data: session, error: loginError } = await accountClient().auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });
    if (!loginError && session.session && session.user?.email) {
      // The account remains usable even if delivery fails. Minha conta offers a retry.
      await sendActivationLink(session.user.email).catch(() => undefined);
    }
    return { signedIn: !loginError && Boolean(session.session) };
  });

export const requestAccountActivation = createServerFn({ method: "POST" }).handler(async () => {
  const { user } = await requireAccount({ allowOverdue: true });
  if (!user.email || !accountActivation(user)?.pending)
    throw new Error("Não há ativação pendente para esta conta.");
  await sendActivationLink(user.email);
  return { ok: true };
});

export const resendSignupConfirmation = createServerFn({ method: "POST" })
  .validator(z.object({ email: emailSchema }))
  .handler(async ({ data }) => {
    const { error } = await accountClient().auth.resend({
      type: "signup",
      email: data.email,
      options: { emailRedirectTo: accountEmailLink(false) },
    });
    if (error)
      throw new Error(
        error.status === 429
          ? "Muitas solicitações. Aguarde um pouco antes de tentar novamente."
          : "Não foi possível solicitar o reenvio. Aguarde um pouco e tente novamente.",
      );
    return { ok: true };
  });

export const signOut = createServerFn({ method: "POST" }).handler(async () => {
  const { error } = await accountClient().auth.signOut({ scope: "local" });
  if (error) throw new Error("Não foi possível sair. Tente novamente.");
  return { ok: true };
});

export const recoverPassword = createServerFn({ method: "POST" })
  .validator(z.object({ email: emailSchema }))
  .handler(async ({ data }) => {
    const { error } = await accountClient().auth.resetPasswordForEmail(data.email, {
      redirectTo: accountCallback("/redefinir-senha"),
    });
    if (error)
      throw new Error("Não foi possível solicitar a recuperação. Tente novamente mais tarde.");
    return { ok: true };
  });

export const updatePassword = createServerFn({ method: "POST" })
  .validator(resetPasswordSchema)
  .handler(async ({ data }) => {
    const client = temporaryAccountClient();
    const verified = await client.auth.verifyOtp({
      email: data.email,
      token: data.token,
      type: "recovery",
    });
    if (verified.error || !verified.data.session)
      throw new Error("Código inválido ou expirado. Solicite um novo código de recuperação.");
    const mfa = await readMfaRequirement(client);
    if (mfa.required) {
      if (!data.mfaCode) {
        try {
          await client.auth.signOut({ scope: "local" });
        } catch {
          // This recovery session is temporary and is discarded with the request.
        }
        return { ok: false as const, reason: "mfa_required" as const };
      }
      if (!mfa.factorId)
        throw new Error("Não foi possível localizar o segundo fator necessário para esta conta.");
      await completeMfaChallenge(client, mfa.factorId, data.mfaCode);
    }
    const { error } = await client.auth.updateUser({ password: data.password });
    if (error)
      throw new Error(
        "Não foi possível alterar a senha. Solicite um novo código de recuperação e tente novamente.",
      );
    const logout = await client.auth.signOut({ scope: "global" });
    if (logout.error)
      throw new Error(
        "Senha atualizada. Entre com a nova senha. Não foi possível encerrar as sessões anteriores, solicite ajuda pelo contato do site.",
      );
    return { ok: true };
  });

export const changePassword = createServerFn({ method: "POST" })
  .validator(changePasswordSchema)
  .handler(async ({ data }) => {
    const { client, user } = await requireAccount();
    if (!user.email) throw new Error("Não foi possível validar sua senha atual.");

    // Verify the current password in a temporary client so the browser session stays private.
    const verificationClient = temporaryAccountClient();
    try {
      const { data: verification, error: verificationError } =
        await verificationClient.auth.signInWithPassword({
          email: user.email,
          password: data.currentPassword,
        });
      if (verificationError || verification.user?.id !== user.id) {
        throw new Error("A senha atual não confere. Confira e tente novamente.");
      }

      // Keep the password update on the authenticated request session. requireAccount() has
      // already enforced AAL2 for MFA users; the temporary password-check session is AAL1.
      const { error } = await client.auth.updateUser({ password: data.password });
      if (error?.code === "weak_password") {
        throw new Error("A nova senha não atende aos requisitos da conta. Escolha outra.");
      }
      if (error?.code === "same_password") {
        throw new Error("Escolha uma senha diferente da atual.");
      }
      if (error) throw new Error("Não foi possível alterar sua senha. Tente novamente.");

      return { ok: true };
    } finally {
      // This verification session is not persisted in a cookie or browser storage.
      try {
        await verificationClient.auth.signOut({ scope: "local" });
      } catch {
        // The temporary client is discarded with this request even if Auth is unavailable.
      }
    }
  });

export const confirmSignup = createServerFn({ method: "POST" })
  .validator(z.object({ token: emailLinkTokenSchema }))
  .handler(async ({ data }) => {
    const client = temporaryAccountClient();
    const { data: result, error } = await client.auth.verifyOtp({
      token_hash: data.token,
      type: "signup",
    });
    if (error || !result.user?.email_confirmed_at)
      throw new Error("Link inválido ou expirado. Solicite uma nova confirmação.");
    await client.auth.signOut({ scope: "local" });
    return { ok: true };
  });

export const activateAccount = createServerFn({ method: "POST" })
  .validator(z.object({ token: emailLinkTokenSchema, whatsapp: whatsappSchema }))
  .handler(async ({ data }) => {
    const { user } = await requireAccount({ allowOverdue: true });
    const activation = accountActivation(user);
    if (!activation || !user.email) throw new Error("Não há ativação pendente para esta conta.");
    if (!activation.pending) return { ok: true, rewardEarned: activation.rewardEarned };

    const verifier = temporaryAccountClient();
    const { data: verified, error } = await verifier.auth.verifyOtp({
      token_hash: data.token,
      type: "magiclink",
    });
    if (verified.session) await verifier.auth.signOut({ scope: "local" });
    if (
      error ||
      !verified.session ||
      verified.user?.id !== user.id ||
      verified.user.email !== user.email
    )
      throw new Error("Link inválido ou expirado. Solicite um novo link na sua conta.");

    const { data: activatedAt, error: updateError } = await accountAdminClient().rpc(
      "complete_consumer_activation",
      {
        account_id: user.id,
        verified_email: user.email,
        whatsapp: data.whatsapp,
      },
    );
    checkAccountError(updateError);
    if (typeof activatedAt !== "string")
      throw new Error("Não foi possível ativar a conta. Recarregue a página e tente novamente.");
    return { ok: true, rewardEarned: Date.parse(activatedAt) <= Date.parse(activation.deadline) };
  });

export const getProfile = createServerFn({ method: "GET" }).handler(async () => {
  const { client, user } = await requireAccount();
  const { data, error } = await client
    .from("profiles")
    .select("full_name")
    .eq("user_id", user.id)
    .maybeSingle();
  checkAccountError(error);
  return { fullName: data?.full_name ?? String(user.user_metadata.full_name ?? "") };
});

export const saveProfile = createServerFn({ method: "POST" })
  .validator(profileSchema)
  .handler(async ({ data }) => {
    const { client, user } = await requireAccount();
    const { error } = await client
      .from("profiles")
      .upsert({ user_id: user.id, full_name: data.fullName, updated_at: new Date().toISOString() });
    checkAccountError(error);
    return { ok: true };
  });

export const getSavedItems = createServerFn({ method: "GET" }).handler(async () => {
  const { client, user } = await requireAccount();
  const [favorites, recent] = await Promise.all([
    client
      .from("user_favorites")
      .select("product_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    client
      .from("user_recent_views")
      .select("product_id")
      .eq("user_id", user.id)
      .order("viewed_at", { ascending: false })
      .limit(12),
  ]);
  checkAccountError(favorites.error);
  checkAccountError(recent.error);
  return {
    favorites: (favorites.data ?? []).map((item) => String(item.product_id)),
    recent: (recent.data ?? []).map((item) => String(item.product_id)),
  };
});

export const setFavorite = createServerFn({ method: "POST" })
  .validator(z.object({ productId: productIdSchema, saved: z.boolean() }))
  .handler(async ({ data }) => {
    const { client, user } = await requireAccount();
    const result = data.saved
      ? await client
          .from("user_favorites")
          .upsert(
            { user_id: user.id, product_id: data.productId },
            { onConflict: "user_id,product_id", ignoreDuplicates: true },
          )
      : await client
          .from("user_favorites")
          .delete()
          .eq("user_id", user.id)
          .eq("product_id", data.productId);
    checkAccountError(result.error);
    return { ok: true };
  });

export const recordRecentView = createServerFn({ method: "POST" })
  .validator(z.object({ productId: productIdSchema }))
  .handler(async ({ data }) => {
    const { client } = await requireAccount();
    const { error } = await client.rpc("record_recent_view", { target_product_id: data.productId });
    checkAccountError(error);
    return { ok: true };
  });

export const clearSavedItems = createServerFn({ method: "POST" })
  .validator(z.object({ kind: z.enum(["favorites", "recent"]) }))
  .handler(async ({ data }) => {
    const { client, user } = await requireAccount();
    const { error } = await client
      .from(data.kind === "favorites" ? "user_favorites" : "user_recent_views")
      .delete()
      .eq("user_id", user.id);
    checkAccountError(error);
    return { ok: true };
  });

export const importFavorites = createServerFn({ method: "POST" })
  .validator(z.object({ ids: z.array(productIdSchema).max(200) }))
  .handler(async ({ data }) => {
    const { client, user } = await requireAccount();
    const ids = [...new Set(data.ids)];
    if (!ids.length) return { imported: 0 };
    // Public catalog RLS filters unpublished, expired and demonstration-only references.
    const products = await client.from("products").select("id").in("id", ids);
    checkAccountError(products.error);
    const rows = (products.data ?? []).map((product) => ({
      user_id: user.id,
      product_id: product.id,
    }));
    if (rows.length) {
      const { error } = await client
        .from("user_favorites")
        .upsert(rows, { onConflict: "user_id,product_id", ignoreDuplicates: true });
      checkAccountError(error);
    }
    return { imported: rows.length };
  });

export const importRecentViews = createServerFn({ method: "POST" })
  .validator(z.object({ ids: z.array(productIdSchema).max(12) }))
  .handler(async ({ data }) => {
    const { client } = await requireAccount();
    const ids = [...new Set(data.ids)];
    if (!ids.length) return { imported: 0 };
    const { data: imported, error } = await client.rpc("import_recent_views", {
      target_product_ids: ids,
    });
    checkAccountError(error);
    return { imported: Number(imported ?? 0) };
  });

export const getWalletEntries = createServerFn({ method: "GET" }).handler(async () => {
  const { client } = await requireAccount();
  const { data, error } = await client.rpc("wallet_list_entries");
  checkAccountError(error);
  return { entries: (data ?? []) as string[] };
});

const walletEntrySchema = z
  .string()
  .regex(/^(quest:(whatsapp|instagram)|redeem:[A-Za-z0-9:_-]{1,120}:[1-3])$/);

/** Grava conquistas e resgates; o servidor valida custo, duplicidade e saldo. */
export const addWalletEntries = createServerFn({ method: "POST" })
  .validator(z.object({ entries: z.array(walletEntrySchema).min(1).max(50) }))
  .handler(async ({ data }) => {
    const { client } = await requireAccount();
    const { data: status, error } = await client.rpc("wallet_add_entries", {
      new_entries: data.entries,
    });
    checkAccountError(error);
    return { status: String(status) as "ok" | "insufficient" | "invalid" };
  });

export const requestEmailChange = createServerFn({ method: "POST" })
  .validator(emailChangeSchema)
  .handler(async ({ data }) => {
    const { client, user } = await requireAccount();
    const nextEmail = data.email.trim();
    if (user.email && nextEmail.toLowerCase() === user.email.toLowerCase()) {
      throw new Error("Informe um e-mail diferente do atual.");
    }
    const { error } = await client.auth.updateUser(
      { email: nextEmail },
      { emailRedirectTo: accountCallback("/minha-conta#perfil") },
    );
    if (error) {
      throw new Error(
        error.status === 429
          ? "Muitas solicitações. Aguarde um pouco antes de tentar novamente."
          : "Não foi possível solicitar a troca de e-mail agora. Tente novamente mais tarde.",
      );
    }
    return { ok: true, pendingEmail: nextEmail };
  });

export const signOutSessions = createServerFn({ method: "POST" })
  .validator(signOutScopeSchema)
  .handler(async ({ data }) => {
    const { client } = await requireAccount();
    const { error } = await client.auth.signOut({ scope: data.scope });
    if (error) {
      throw new Error(
        data.scope === "others"
          ? "Não foi possível encerrar as outras sessões. Tente novamente."
          : "Não foi possível sair de todos os dispositivos. Tente novamente.",
      );
    }
    return { ok: true, scope: data.scope };
  });

export const requestAccountDeletionCode = createServerFn({ method: "POST" }).handler(async () => {
  const { user } = await requireAccount();
  if (!user.email || !user.email_confirmed_at)
    throw new Error("Não há um e-mail de acesso confirmado para validar esta solicitação.");

  const admin = accountAdminClient();
  await assertAccountCanBeDeleted(admin, user);

  const challengeClient = temporaryAccountClient();
  let error: Awaited<ReturnType<typeof challengeClient.auth.signInWithOtp>>["error"];
  try {
    ({ error } = await challengeClient.auth.signInWithOtp({
      email: user.email,
      options: { shouldCreateUser: false },
    }));
  } catch {
    throw new Error("Não foi possível enviar o código de confirmação. Tente novamente.");
  }
  if (error) {
    throw new Error(
      error.status === 429 || error.code === "over_email_send_rate_limit"
        ? "Muitas solicitações. Aguarde um pouco antes de pedir outro código."
        : "Não foi possível enviar o código de confirmação. Tente novamente.",
    );
  }
  return { ok: true };
});

export const deleteAccount = createServerFn({ method: "POST" })
  .validator(accountDeletionSchema)
  .handler(async ({ data }) => {
    const { client, user } = await requireAccount();
    if (!user.email || !user.email_confirmed_at)
      throw new Error("Não há um e-mail de acesso confirmado para validar esta solicitação.");

    // Check server configuration and operator status before consuming the one-time email code.
    const admin = accountAdminClient();
    await assertAccountCanBeDeleted(admin, user);

    const verificationClient = temporaryAccountClient();
    let verification: Awaited<ReturnType<typeof verificationClient.auth.verifyOtp>>["data"];
    let verificationError: Awaited<ReturnType<typeof verificationClient.auth.verifyOtp>>["error"];
    try {
      try {
        ({ data: verification, error: verificationError } = await verificationClient.auth.verifyOtp(
          {
            email: user.email,
            token: data.token,
            type: "email",
          },
        ));
      } catch {
        throw new Error("Não foi possível verificar o código agora. Tente novamente.");
      }
      if (verificationError || verification.user?.id !== user.id || !verification.session) {
        throw new Error("Código inválido ou expirado. Solicite um novo código e tente novamente.");
      }

      let error: Awaited<ReturnType<typeof admin.auth.admin.deleteUser>>["error"];
      try {
        ({ error } = await admin.auth.admin.deleteUser(user.id, false));
      } catch {
        throw new Error(
          "Não foi possível confirmar o resultado da exclusão. Atualize a página e verifique sua conta antes de tentar novamente.",
        );
      }
      if (error?.code === "23503") {
        throw new Error(
          "A exclusão não foi concluída porque há dados vinculados que precisam ser preservados. Nenhum registro foi removido.",
        );
      }
      if (error) {
        throw new Error(
          "Não foi possível confirmar o resultado da exclusão. Atualize a página e verifique sua conta antes de tentar novamente.",
        );
      }
    } finally {
      try {
        await verificationClient.auth.signOut({ scope: "local" });
      } catch {
        // The temporary client is discarded with this request.
      }
    }

    // The account is already deleted; always return success even if local cookie cleanup fails.
    try {
      await client.auth.signOut({ scope: "local" });
    } catch {
      // The deleted user can no longer renew this session.
    }
    return { ok: true };
  });

export const exportAccountData = createServerFn({ method: "POST" }).handler(async () => {
  const { client, user } = await requireAccount();
  const [profile, favorites, recent] = await Promise.all([
    client
      .from("profiles")
      .select("full_name, created_at, updated_at")
      .eq("user_id", user.id)
      .maybeSingle(),
    client
      .from("user_favorites")
      .select("product_id, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    client
      .from("user_recent_views")
      .select("product_id, viewed_at")
      .eq("user_id", user.id)
      .order("viewed_at", { ascending: false })
      .limit(12),
  ]);
  checkAccountError(profile.error);
  checkAccountError(favorites.error);
  checkAccountError(recent.error);

  return {
    schemaVersion: "1.0" as const,
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email ?? "",
      createdAt: user.created_at ?? null,
      emailConfirmedAt: accountActivation(user)
        ? (user.app_metadata.activated_at ?? null)
        : (user.email_confirmed_at ?? null),
      ...(typeof user.user_metadata?.activation_whatsapp === "string"
        ? { whatsapp: user.user_metadata.activation_whatsapp }
        : {}),
      termsVersion:
        typeof user.user_metadata?.terms_version === "string"
          ? user.user_metadata.terms_version
          : null,
      termsAcceptedAt:
        typeof user.user_metadata?.terms_accepted_at === "string"
          ? user.user_metadata.terms_accepted_at
          : null,
    },
    profile: {
      fullName: profile.data?.full_name ?? String(user.user_metadata?.full_name ?? ""),
      createdAt: profile.data?.created_at ?? null,
      updatedAt: profile.data?.updated_at ?? null,
    },
    favorites: (favorites.data ?? []).map((row) => ({
      productId: String(row.product_id),
      createdAt: row.created_at ? String(row.created_at) : null,
    })),
    recentViews: (recent.data ?? []).map((row) => ({
      productId: String(row.product_id),
      viewedAt: row.viewed_at ? String(row.viewed_at) : null,
    })),
  };
});
