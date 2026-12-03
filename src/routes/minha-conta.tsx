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
  importRecentViews,
} from "@/services/account-service";
import { accountKeys, useSavedItems } from "@/hooks/use-account";
import { productQueries } from "@/services/queries";
import {
  GUEST_FAVORITES_KEY,
  GUEST_RECENTLY_VIEWED_KEY,
  readStringList,
} from "@/lib/local-preferences";
import { Shell, SolPageShell } from "@/components/home3/shell";
import type { Product } from "@/types";

export const Route = createFileRoute("/minha-conta")({
  head: () => ({
    meta: [{ title: "Minha conta | Tô Liso" }, { name: "robots", content: "noindex" }],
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
        | { kind: "importRecent" }
        | { kind: "logout" },
    ) => {
      if (action.kind === "remove")
        return setFavorite({ data: { productId: action.id, saved: false } });
      if (action.kind === "clear") return clearSavedItems({ data: { kind: action.list } });
      if (action.kind === "import") {
        const localIds = readStringList(GUEST_FAVORITES_KEY).slice(0, 200);
        if (localIds.length === 0) {
          toast("Nenhum favorito salvo neste dispositivo para importar.");
          return { imported: 0 };
        }
        const result = await importFavorites({ data: { ids: localIds } });
        return result;
      }
      if (action.kind === "importRecent") {
        const localIds = readStringList(GUEST_RECENTLY_VIEWED_KEY).slice(0, 12);
        if (localIds.length === 0) {
          toast("Nenhum histórico local para importar neste dispositivo.");
          return null;
        }
        return importRecentViews({ data: { ids: localIds } });
      }
      await signOut();
      await client.cancelQueries({ queryKey: accountKeys.private });
      client.removeQueries({ queryKey: accountKeys.private });
      window.location.assign("/");
      return { ok: true };
    },
    onSuccess: async (result, action) => {
      if (action.kind === "logout") return;
      await client.invalidateQueries({ queryKey: accountKeys.saved(userId) });
      if (action.kind === "remove") toast.success("Favorito removido da sua conta.");
      if (action.kind === "import" && result && "imported" in result)
        toast.success(`${result.imported} favoritos encontrados no catálogo e importados.`);
      if (action.kind === "importRecent" && result && "imported" in result)
        toast.success(
          result.imported > 0
            ? `${result.imported} itens de histórico importados para sua conta.`
            : "Nenhum item do histórico local está disponível no catálogo atual.",
        );
      if (action.kind === "clear")
        toast.success(
          action.list === "favorites"
            ? "Favoritos apagados da sua conta."
            : "Histórico apagado da sua conta.",
        );
    },
    onError: (error) => toast.error(error.message),
  });
  const byId = new Map((products.data ?? []).map((product) => [product.id, product]));
  const action = mutation.variables;
  const isLoggingOut = mutation.isPending && action?.kind === "logout";
  const isImporting = mutation.isPending && action?.kind === "import";
  const isImportingRecent = mutation.isPending && action?.kind === "importRecent";
  const isClearingFavorites =
    mutation.isPending && action?.kind === "clear" && action.list === "favorites";
  const isClearingRecent =
    mutation.isPending && action?.kind === "clear" && action.list === "recent";
  const pendingRemovalId = mutation.isPending && action?.kind === "remove" ? action.id : undefined;
  if (account.isPending)
    return (
      <SolPageShell>
        <Shell className="max-w-6xl space-y-6 py-12">
          <div role="status" aria-busy="true" className="sol-card space-y-4 p-8">
            <span className="sr-only">Verificando sua sessão…</span>
            <div className="h-5 w-32 animate-pulse rounded-full bg-secondary" />
            <div className="h-9 w-56 animate-pulse rounded-full bg-secondary" />
            <div className="h-4 w-72 animate-pulse rounded-full bg-secondary" />
          </div>
        </Shell>
      </SolPageShell>
    );
  if (account.error)
    return (
      <SolPageShell>
        <Shell className="py-12">
          <Retry
            error={account.error}
            retry={() => void account.refetch()}
            isFetching={account.isFetching}
          />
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
            <span className="inline-flex w-fit items-center rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
              Seu espaço
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Minha conta</h1>
            <p className="mt-3 text-muted-foreground">
              Seus achados guardados, seu histórico e seu perfil.
            </p>
          </div>
          <button
            type="button"
            disabled={mutation.isPending}
            aria-busy={isLoggingOut}
            className="sol-pill-ghost text-sm"
            onClick={() => mutation.mutate({ kind: "logout" })}
          >
            {isLoggingOut ? "Saindo…" : "Sair da conta"}
          </button>
        </header>
        <section className="sol-card p-5 sm:p-8" aria-labelledby="profile-heading">
          <h2 id="profile-heading" className="text-xl font-bold">
            Perfil
          </h2>
          {profile.isPending ? (
            <div role="status" aria-busy="true" className="mt-5 max-w-lg space-y-4">
              <span className="sr-only">Carregando perfil…</span>
              <div className="h-11 w-full animate-pulse rounded-2xl bg-secondary" />
              <div className="h-6 w-2/3 animate-pulse rounded-full bg-secondary" />
              <div className="h-11 w-40 animate-pulse rounded-full bg-secondary" />
            </div>
          ) : profile.error ? (
            <Retry
              error={profile.error}
              retry={() => void profile.refetch()}
              isFetching={profile.isFetching}
            />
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
          <Retry
            error={saved.error}
            retry={() => void saved.refetch()}
            isFetching={saved.isFetching}
          />
        ) : saved.isPending ? (
          <div role="status" aria-busy="true" className="sol-card space-y-4 p-5 sm:p-8">
            <span className="sr-only">Carregando seus itens…</span>
            <div className="h-6 w-44 animate-pulse rounded-full bg-secondary" />
            <div className="h-14 w-full animate-pulse rounded-2xl bg-secondary" />
            <div className="h-14 w-full animate-pulse rounded-2xl bg-secondary" />
          </div>
        ) : (
          <>
            {products.error ? (
              <Retry
                error={products.error}
                retry={() => void products.refetch()}
                isFetching={products.isFetching}
              />
            ) : null}
            <section className="sol-card p-5 sm:p-8" aria-labelledby="favorites-heading">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="favorites-heading" className="text-xl font-bold">
                  Favoritos ({saved.data?.favorites.length ?? 0})
                </h2>
                <button
                  type="button"
                  disabled={mutation.isPending || !saved.data?.favorites.length}
                  aria-busy={isClearingFavorites}
                  className="sol-pill-ghost text-sm"
                  onClick={() => mutation.mutate({ kind: "clear", list: "favorites" })}
                >
                  {isClearingFavorites ? "Limpando favoritos…" : "Limpar favoritos"}
                </button>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Os favoritos desta conta ficam disponíveis em outros dispositivos. A importação
                abaixo traz apenas produtos públicos válidos salvos neste navegador.
              </p>
              <button
                type="button"
                className="sol-pill-ghost mt-4 text-sm"
                disabled={mutation.isPending}
                aria-busy={isImporting}
                onClick={() => mutation.mutate({ kind: "import" })}
              >
                {isImporting ? "Importando favoritos…" : "Importar favoritos deste dispositivo"}
              </button>
              <SavedList
                ids={saved.data?.favorites ?? []}
                products={byId}
                loading={products.isPending}
                disabled={mutation.isPending}
                pendingRemovalId={pendingRemovalId}
                onRemove={(id) => mutation.mutate({ kind: "remove", id })}
              />
            </section>
            <section className="sol-card p-5 sm:p-8" aria-labelledby="recent-heading">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="recent-heading" className="text-xl font-bold">
                  Vistos recentemente
                </h2>
                <button
                  type="button"
                  disabled={mutation.isPending || !saved.data?.recent.length}
                  aria-busy={isClearingRecent}
                  className="sol-pill-ghost text-sm"
                  onClick={() => mutation.mutate({ kind: "clear", list: "recent" })}
                >
                  {isClearingRecent ? "Limpando histórico…" : "Limpar histórico"}
                </button>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Até 12 produtos, do mais recente ao mais antigo. Seu histórico anterior de visitante
                permanece neste dispositivo até você importar.
              </p>
              <button
                type="button"
                className="sol-pill-ghost mt-4 text-sm"
                disabled={mutation.isPending}
                aria-busy={isImportingRecent}
                onClick={() => mutation.mutate({ kind: "importRecent" })}
              >
                {isImportingRecent
                  ? "Importando histórico…"
                  : "Importar histórico deste dispositivo"}
              </button>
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
  pendingRemovalId,
}: {
  ids: string[];
  products: Map<string, Product>;
  loading: boolean;
  onRemove?: (id: string) => void;
  disabled: boolean;
  pendingRemovalId?: string;
}) {
  if (loading && ids.length)
    return (
      <div role="status" aria-busy="true" className="mt-5 space-y-3">
        <span className="sr-only">Carregando produtos…</span>
        {ids.slice(0, 3).map((id) => (
          <div key={id} className="flex items-center gap-3 py-2">
            <div className="size-14 shrink-0 animate-pulse rounded-xl bg-secondary" />
            <div className="h-4 flex-1 animate-pulse rounded-full bg-secondary" />
          </div>
        ))}
      </div>
    );
  if (!ids.length)
    return (
      <p className="mt-6 text-sm text-muted-foreground">
        Nenhum produto por aqui ainda.{" "}
        <Link to="/ofertas" className="font-semibold text-primary underline underline-offset-4">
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
                aria-busy={pendingRemovalId === id}
                className="sol-pill-ghost shrink-0 text-sm"
                aria-label={`${pendingRemovalId === id ? "Removendo" : "Remover"} ${product?.name ?? "produto indisponível"} dos favoritos`}
                onClick={() => onRemove(id)}
              >
                {pendingRemovalId === id ? "Removendo…" : "Remover"}
              </button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

function Retry({
  error,
  retry,
  isFetching,
}: {
  error: Error;
  retry: () => void;
  isFetching: boolean;
}) {
  return (
    <div role="alert" className="sol-card border border-destructive/25 p-6">
      <p className="text-sm font-medium text-destructive">{error.message}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          className="sol-pill-ghost text-sm"
          onClick={retry}
          disabled={isFetching}
          aria-busy={isFetching}
        >
          {isFetching ? "Tentando novamente…" : "Tentar novamente"}
        </button>
        <a className="sol-pill-ghost text-sm" href="/entrar">
          Entrar novamente
        </a>
      </div>
    </div>
  );
}
