import { ProfileForm } from "@/components/auth/profile-form";
import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getAccount,
  getProfile,
  signOut,
  setFavorite,
  clearSavedItems,
  importFavorites,
} from "@/services/account-service";
import { accountKeys, useSavedItems } from "@/hooks/use-account";
import { productQueries } from "@/services/queries";
import { GUEST_FAVORITES_KEY, readStringList } from "@/lib/local-preferences";
import { Shell, SolPageShell } from "@/components/home3/shell";
import type { Product } from "@/types";

export const Route = createFileRoute("/minha-conta")({
  head: () => ({
    meta: [{ title: "Minha conta | EconomizAI" }, { name: "robots", content: "noindex" }],
  }),
  beforeLoad: async ({ location }) => {
    const account = await getAccount();
    if (!account.user)
      throw redirect({ href: `/entrar?next=${encodeURIComponent(location.href)}` });
    return { accountUser: account.user };
  },
  component: AccountPage,
});

function AccountPage() {
  const { account, saved, userId } = useSavedItems();
  const user = account.data?.user;
  const client = useQueryClient();
  const profile = useQuery({
    queryKey: accountKeys.profile(userId),
    queryFn: () => getProfile(),
    enabled: Boolean(userId),
    refetchOnWindowFocus: true,
  });
  const products = useQuery(
    productQueries.byIds([
      ...new Set([...(saved.data?.favorites ?? []), ...(saved.data?.recent ?? [])]),
    ]),
  );
  const mutation = useMutation({
    mutationFn: async (
      action:
        | { kind: "remove"; id: string }
        | { kind: "clear"; list: "favorites" | "recent" }
        | { kind: "import" }
        | { kind: "logout" },
    ) => {
      if (action.kind === "remove")
        return setFavorite({ data: { productId: action.id, saved: false } });
      if (action.kind === "clear") return clearSavedItems({ data: { kind: action.list } });
      if (action.kind === "import") {
        const result = await importFavorites({
          data: { ids: readStringList(GUEST_FAVORITES_KEY).slice(0, 200) },
        });
        toast.success(`${result.imported} favoritos encontrados no catálogo e importados.`);
        return result;
      }
      await signOut();
      await client.cancelQueries({ queryKey: accountKeys.private });
      client.removeQueries({ queryKey: accountKeys.private });
      window.location.assign("/");
      return { ok: true };
    },
    onSuccess: () => client.invalidateQueries({ queryKey: accountKeys.saved(userId) }),
    onError: (error) => toast.error(error.message),
  });
  const byId = new Map((products.data ?? []).map((product) => [product.id, product]));
  if (account.isPending)
    return (
      <SolPageShell>
        <Shell className="py-12">
          <p role="status" className="sol-card p-8 text-sm font-semibold text-muted-foreground">
            Verificando sua sessão…
          </p>
        </Shell>
      </SolPageShell>
    );
  if (account.error)
    return (
      <SolPageShell>
        <Shell className="py-12">
          <Retry error={account.error} retry={() => void account.refetch()} />
        </Shell>
      </SolPageShell>
    );
  if (!user)
    return (
      <SolPageShell>
        <Shell className="py-12">
          <div className="sol-card max-w-md p-8">
            <p className="text-base font-bold text-foreground">Sua sessão terminou.</p>
            <a href="/entrar" className="sol-pill mt-4 text-sm">
              Entrar novamente
            </a>
          </div>
        </Shell>
      </SolPageShell>
    );
  return (
    <SolPageShell>
      <Shell className="max-w-6xl space-y-8 py-10 sm:py-16">
        <header className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <span className="inline-flex w-fit items-center rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-primary">
              Seu espaço
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Minha conta</h1>
            <p className="mt-3 text-muted-foreground">
              Seu perfil, favoritos e últimos produtos vistos.
            </p>
          </div>
          <button
            type="button"
            disabled={mutation.isPending}
            className="sol-pill-ghost text-sm"
            onClick={() => mutation.mutate({ kind: "logout" })}
          >
            Sair da conta
          </button>
        </header>
        <section className="sol-card p-5 sm:p-8" aria-labelledby="profile-heading">
          <h2 id="profile-heading" className="text-xl font-bold">
            Perfil
          </h2>
          {profile.isPending ? (
            <p role="status">Carregando perfil…</p>
          ) : profile.error ? (
            <Retry error={profile.error} retry={() => void profile.refetch()} />
          ) : (
            <ProfileForm
              key={user.id}
              email={user.email}
              fullName={profile.data?.fullName ?? user.name}
              userId={user.id}
            />
          )}
        </section>
        {saved.error ? (
          <Retry error={saved.error} retry={() => void saved.refetch()} />
        ) : saved.isPending ? (
          <p role="status">Carregando seus itens…</p>
        ) : (
          <>
            {products.error ? (
              <Retry error={products.error} retry={() => void products.refetch()} />
            ) : null}
            <section className="sol-card p-5 sm:p-8" aria-labelledby="favorites-heading">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="favorites-heading" className="text-xl font-bold">
                  Favoritos ({saved.data?.favorites.length ?? 0})
                </h2>
                <button
                  disabled={mutation.isPending || !saved.data?.favorites.length}
                  className="sol-pill-ghost text-sm"
                  onClick={() => mutation.mutate({ kind: "clear", list: "favorites" })}
                >
                  Limpar favoritos
                </button>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Os favoritos desta conta ficam disponíveis em outros dispositivos. A importação
                abaixo traz apenas produtos públicos válidos salvos neste navegador.
              </p>
              <button
                className="sol-pill-ghost mt-4 text-sm"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate({ kind: "import" })}
              >
                Importar favoritos deste dispositivo
              </button>
              <SavedList
                ids={saved.data?.favorites ?? []}
                products={byId}
                loading={products.isPending}
                disabled={mutation.isPending}
                onRemove={(id) => mutation.mutate({ kind: "remove", id })}
              />
            </section>
            <section className="sol-card p-5 sm:p-8" aria-labelledby="recent-heading">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="recent-heading" className="text-xl font-bold">
                  Vistos recentemente
                </h2>
                <button
                  disabled={mutation.isPending || !saved.data?.recent.length}
                  className="sol-pill-ghost text-sm"
                  onClick={() => mutation.mutate({ kind: "clear", list: "recent" })}
                >
                  Limpar histórico
                </button>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Até 12 produtos, do mais recente ao mais antigo. Seu histórico anterior de visitante
                permanece apenas no dispositivo.
              </p>
              <SavedList
                ids={saved.data?.recent ?? []}
                products={byId}
                loading={products.isPending}
                disabled={mutation.isPending}
              />
            </section>
          </>
        )}
      </Shell>
    </SolPageShell>
  );
}

function SavedList({
  ids,
  products,
  loading,
  onRemove,
  disabled,
}: {
  ids: string[];
  products: Map<string, Product>;
  loading: boolean;
  onRemove?: (id: string) => void;
  disabled: boolean;
}) {
  if (loading && ids.length)
    return (
      <p role="status" className="mt-5">
        Carregando produtos…
      </p>
    );
  if (!ids.length)
    return (
      <p className="mt-6 text-sm text-muted-foreground">
        Nenhum produto por aqui ainda.{" "}
        <Link to="/ofertas" className="font-semibold underline">
          Explorar ofertas
        </Link>
      </p>
    );
  return (
    <ul className="mt-5 divide-y divide-border">
      {ids.map((id) => {
        const product = products.get(id);
        return (
          <li key={id} className="flex items-center justify-between gap-4 py-4">
            {product ? (
              <Link
                to="/ofertas/$slug"
                params={{ slug: product.slug }}
                className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-primary"
              >
                <img
                  src={product.image}
                  alt=""
                  width={56}
                  height={56}
                  className="size-14 shrink-0 rounded-xl object-cover"
                />
                <span className="text-sm font-semibold">{product.name}</span>
              </Link>
            ) : (
              <span className="text-sm text-muted-foreground">
                Produto indisponível no catálogo atual
              </span>
            )}
            {onRemove ? (
              <button
                disabled={disabled}
                type="button"
                className="sol-pill-ghost shrink-0"
                aria-label={`Remover ${product?.name ?? "produto indisponível"} dos favoritos`}
                onClick={() => onRemove(id)}
              >
                Remover
              </button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

function Retry({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div role="alert" className="sol-card p-5">
      <p>{error.message}</p>
      <button className="sol-pill-ghost mt-3" onClick={retry}>
        Tentar novamente
      </button>
      <a className="sol-pill-ghost ml-3" href="/entrar">
        Entrar novamente
      </a>
    </div>
  );
}
