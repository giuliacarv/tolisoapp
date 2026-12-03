import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  emailSchema,
  loginSchema,
  registrationSchema,
  accountCodeSchema,
  resetPasswordSchema,
  productIdSchema,
  profileSchema,
} from "@/domain/account";
import {
  accountClient,
  temporaryAccountClient,
  accountConfiguration,
  accountCallback,
  requireAccount,
  checkAccountError,
} from "./account.server";

export const getAccount = createServerFn({ method: "GET" }).handler(async () => {
  const config = accountConfiguration();
  if (config.kind === "missing") return { configured: false, user: null };
  if (config.kind === "incomplete")
    throw new Error("Configuração incompleta: informe a URL e a chave pública do Supabase.");
  if (config.kind === "invalid_url")
    throw new Error("A URL do Supabase é inválida ou não usa HTTPS.");
  const { data, error } = await accountClient().auth.getUser();
  if (error && error.name !== "AuthSessionMissingError") {
    if (!error.status || error.status >= 500)
      throw new Error("O serviço de contas está temporariamente indisponível.");
  }
  return {
    configured: true,
    user: data.user
      ? {
          id: data.user.id,
          email: data.user.email ?? "",
          name: String(data.user.user_metadata.full_name ?? ""),
        }
      : null,
  };
});

export const signIn = createServerFn({ method: "POST" })
  .validator(loginSchema)
  .handler(async ({ data }) => {
    const { error } = await accountClient().auth.signInWithPassword(data);
    if (error)
      throw new Error(
        error.code === "email_not_confirmed"
          ? "Confirme seu e-mail antes de entrar."
          : "Não foi possível entrar. Confira e-mail e senha e tente novamente.",
      );
    return { ok: true };
  });

export const signUp = createServerFn({ method: "POST" })
  .validator(registrationSchema)
  .handler(async ({ data }) => {
    const { data: result, error } = await accountClient().auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        emailRedirectTo: accountCallback(),
        data: {
          full_name: data.fullName,
          terms_version: "2026-12-01",
          terms_accepted_at: new Date().toISOString(),
        },
      },
    });
    if (error)
      throw new Error(
        "Não foi possível concluir o cadastro. Tente novamente mais tarde ou recupere sua senha se já possui uma conta.",
      );
    return { signedIn: Boolean(result.session) };
  });

export const resendSignupConfirmation = createServerFn({ method: "POST" })
  .validator(z.object({ email: emailSchema }))
  .handler(async ({ data }) => {
    const { error } = await accountClient().auth.resend({
      type: "signup",
      email: data.email,
      options: { emailRedirectTo: accountCallback() },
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

export const confirmSignup = createServerFn({ method: "POST" })
  .validator(accountCodeSchema)
  .handler(async ({ data }) => {
    const client = temporaryAccountClient();
    const { data: result, error } = await client.auth.verifyOtp({ ...data, type: "email" });
    if (error || !result.user?.email_confirmed_at)
      throw new Error("Código inválido ou expirado. Solicite uma nova confirmação.");
    await client.auth.signOut({ scope: "local" });
    return { ok: true };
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
