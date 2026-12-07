import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, FolderHeart, Pencil, Plus, Tag, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { AccountConfirmDialog } from "@/components/account/account-confirm-dialog";
import type { UserCustomList } from "@/domain/account-tools";
import { productPriceLabel } from "@/domain/products/price-label";
import { categoryQueries, productQueries } from "@/services/queries";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

export interface AccountListsInterestsSectionProps {
  readonly lists: readonly UserCustomList[];
  readonly interestCategoryIds: readonly string[];
  readonly candidateProducts: readonly Product[];
  readonly productsById: ReadonlyMap<string, Product>;
  readonly onCreateList: (
    name: string,
  ) =>
    | { readonly ok: true; readonly list: UserCustomList }
    | { readonly ok: false; readonly error: string };
  readonly onRenameList: (
    listId: string,
    name: string,
  ) => { readonly ok: true } | { readonly ok: false; readonly error: string };
  readonly onDeleteList: (listId: string) => void;
  readonly onToggleProductInList: (listId: string, productId: string) => boolean;
  readonly onToggleCategoryInterest: (categoryId: string) => void;
  readonly onClearCategoryInterests: () => void;
}

/**
 * Seção funcional "Listas e interesses":
 * 1) Coleções personalizadas (criar, renomear, excluir e organizar produtos).
 * 2) Categorias de interesse reais do catálogo com prévia de ofertas correspondentes.
 */
export function AccountListsInterestsSection({
  lists,
  interestCategoryIds,
  candidateProducts,
  productsById,
  onCreateList,
  onRenameList,
  onDeleteList,
  onToggleProductInList,
  onToggleCategoryInterest,
  onClearCategoryInterests,
}: AccountListsInterestsSectionProps) {
  const categoriesQuery = useQuery(categoryQueries.list());
  const catalogProductsQuery = useQuery(productQueries.list());

  const [newListName, setNewListName] = useState("");
  const [createError, setCreateError] = useState<string>();
  const [selectedListId, setSelectedListId] = useState<string>("");
  const [renamingListId, setRenamingListId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameError, setRenameError] = useState<string>();
  const [pendingDeleteList, setPendingDeleteList] = useState<UserCustomList | null>(null);

  const activeList = useMemo(
    () => lists.find((item) => item.id === selectedListId) ?? lists[0] ?? null,
    [lists, selectedListId],
  );

  const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);
  const interestSet = useMemo(() => new Set(interestCategoryIds), [interestCategoryIds]);

  const matchingInterestProducts = useMemo(() => {
    if (interestSet.size === 0) return [];
    const selectedLabels = new Set(
      categories.filter((cat) => interestSet.has(cat.id)).map((cat) => cat.label),
    );
    return (catalogProductsQuery.data ?? [])
      .filter(
        (product) => interestSet.has(product.categoryId) || selectedLabels.has(product.category),
      )
      .slice(0, 4);
  }, [catalogProductsQuery.data, categories, interestSet]);

  function handleCreateList(event: React.FormEvent) {
    event.preventDefault();
    const result = onCreateList(newListName);
    if (!result.ok) {
      setCreateError(result.error);
      return;
    }
    setNewListName("");
    setCreateError(undefined);
    setSelectedListId(result.list.id);
    toast.success(`Lista "${result.list.name}" criada!`);
  }

  function handleSaveRename(event: React.FormEvent) {
    event.preventDefault();
    if (!renamingListId) return;
    const result = onRenameList(renamingListId, renameValue);
    if (!result.ok) {
      setRenameError(result.error);
      return;
    }
    setRenamingListId(null);
    setRenameValue("");
    setRenameError(undefined);
    toast.success("Nome da lista atualizado.");
  }

  return (
    <div className="space-y-6">
      {/* Parte 1: Coleções personalizadas */}
      <section aria-labelledby="custom-lists-heading" className="sol-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
                <FolderHeart className="size-3.5" strokeWidth={2.2} aria-hidden />
                Listas personalizadas
              </span>
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-foreground">
                Salvo neste navegador
              </span>
            </div>

            <h2 id="custom-lists-heading" className="mt-3 text-2xl font-extrabold text-foreground">
              Organize seus achados do seu jeito.
            </h2>
            <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
              Crie coleções por objetivo (como Casa, Presentes ou Compras do mês) e agrupe os
              produtos que você está avaliando.
            </p>
          </div>
        </div>

        {/* Formulário para criar nova lista */}
        <form
          noValidate
          onSubmit={handleCreateList}
          className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-start"
        >
          <div className="min-w-0 flex-1">
            <label htmlFor="create-list-name" className="sr-only">
              Nome da nova lista
            </label>
            <input
              id="create-list-name"
              type="text"
              maxLength={50}
              value={newListName}
              aria-invalid={Boolean(createError)}
              onChange={(event) => {
                setNewListName(event.target.value);
                setCreateError(undefined);
              }}
              placeholder="Nome da nova lista (ex.: Casa, Presentes, Tech…)"
              className="min-h-12 w-full rounded-full border border-border bg-background px-4 text-sm text-foreground"
            />
            {createError ? (
              <p role="alert" className="mt-1.5 pl-2 text-xs font-semibold text-destructive">
                {createError}
              </p>
            ) : null}
          </div>

          <button type="submit" className="sol-pill shrink-0 text-sm">
            <Plus className="size-4 shrink-0" aria-hidden />
            Criar nova lista
          </button>
        </form>

        {/* Sugestões rápidas quando não há listas ainda */}
        {lists.length === 0 ? (
          <div className="mt-5 rounded-[1.5rem] bg-secondary/60 p-6">
            <p className="text-sm font-bold text-foreground">Comece em 1 clique:</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Escolha um modelo pronto ou digite o nome que preferir acima.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {["Para decidir depois", "Casa e dia a dia", "Ideias de presente"].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    const res = onCreateList(preset);
                    if (res.ok) {
                      setSelectedListId(res.list.id);
                      toast.success(`Lista "${res.list.name}" criada!`);
                    }
                  }}
                  className="sol-chip text-xs"
                >
                  <Plus className="size-3.5 text-[var(--sol-strong)]" aria-hidden />
                  {preset}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            {/* Pílulas de seleção de lista */}
            <div className="flex flex-wrap gap-2" role="group" aria-label="Suas listas criadas">
              {lists.map((list) => {
                const isSelected = activeList?.id === list.id;
                return (
                  <button
                    key={list.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedListId(list.id);
                      setRenamingListId(null);
                    }}
                    className={cn("sol-chip text-xs sm:text-sm", isSelected && "sol-chip-active")}
                  >
                    <span>{list.name}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[0.68rem] font-bold tabular-nums",
                        isSelected ? "bg-white/20 text-white" : "bg-secondary text-foreground",
                      )}
                    >
                      {list.productIds.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Painel da lista ativa */}
            {activeList ? (
              <div className="rounded-[1.5rem] border border-border bg-secondary/40 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                  {renamingListId === activeList.id ? (
                    <form
                      noValidate
                      onSubmit={handleSaveRename}
                      className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
                    >
                      <label htmlFor="rename-list-input" className="sr-only">
                        Novo nome da lista
                      </label>
                      <input
                        id="rename-list-input"
                        type="text"
                        maxLength={50}
                        value={renameValue}
                        onChange={(event) => {
                          setRenameValue(event.target.value);
                          setRenameError(undefined);
                        }}
                        className="min-h-11 min-w-0 flex-1 rounded-full border border-border bg-card px-4 text-sm font-bold text-foreground"
                      />
                      <button type="submit" className="sol-pill px-4 text-xs">
                        Salvar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingListId(null);
                          setRenameError(undefined);
                        }}
                        className="sol-pill-ghost px-3.5 text-xs"
                      >
                        Cancelar
                      </button>
                      {renameError ? (
                        <p role="alert" className="w-full text-xs font-semibold text-destructive">
                          {renameError}
                        </p>
                      ) : null}
                    </form>
                  ) : (
                    <>
                      <div className="min-w-0">
                        <h3 className="truncate text-lg font-extrabold text-foreground">
                          {activeList.name}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {activeList.productIds.length}{" "}
                          {activeList.productIds.length === 1 ? "produto" : "produtos"} nesta lista
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingListId(activeList.id);
                            setRenameValue(activeList.name);
                            setRenameError(undefined);
                          }}
                          className="sol-pill-ghost px-3.5 text-xs"
                        >
                          <Pencil className="size-3.5" aria-hidden />
                          Renomear
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteList(activeList)}
                          className="sol-pill-ghost px-3.5 text-xs hover:border-destructive hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                          Excluir lista
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {activeList.productIds.length === 0 ? (
                  <p className="mt-4 text-sm text-muted-foreground">
                    Esta lista está vazia. Adicione produtos abaixo ou clique em{" "}
                    <strong>Listas</strong> em qualquer item dos seus favoritos.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-2.5">
                    {activeList.productIds.map((productId) => {
                      const product = productsById.get(productId);
                      return (
                        <li
                          key={productId}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3"
                        >
                          {product ? (
                            <Link
                              to="/ofertas/$slug"
                              params={{ slug: product.slug }}
                              className="flex min-w-0 flex-1 items-center gap-3"
                            >
                              <img
                                src={product.image}
                                alt=""
                                width={48}
                                height={48}
                                className="size-12 shrink-0 rounded-xl bg-secondary object-cover"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-foreground">
                                  {product.name}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {product.store} ·{" "}
                                  <strong className="text-foreground">
                                    {productPriceLabel(product)}
                                  </strong>
                                </p>
                              </div>
                            </Link>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              Produto indisponível no catálogo atual
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              onToggleProductInList(activeList.id, productId);
                              toast.success(`Removido da lista "${activeList.name}".`);
                            }}
                            className="sol-pill-ghost px-3 text-xs hover:border-destructive hover:text-destructive"
                          >
                            <X className="size-3.5" aria-hidden />
                            Remover
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {/* Seletor rápido de produtos disponíveis */}
                {candidateProducts.length > 0 ? (
                  <div className="mt-5 border-t border-border pt-4">
                    <p className="text-xs font-bold text-muted-foreground">
                      Adicionar rapidamente à lista &ldquo;{activeList.name}&rdquo;:
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {candidateProducts.slice(0, 8).map((product) => {
                        const included = activeList.productIds.includes(product.id);
                        return (
                          <button
                            key={product.id}
                            type="button"
                            aria-pressed={included}
                            onClick={() => {
                              const nextIncluded = onToggleProductInList(activeList.id, product.id);
                              toast.success(
                                nextIncluded
                                  ? `Adicionado à lista "${activeList.name}".`
                                  : `Removido da lista "${activeList.name}".`,
                              );
                            }}
                            className={cn(
                              "sol-chip max-w-full text-xs",
                              included && "sol-chip-active",
                            )}
                          >
                            {included ? (
                              <Check className="size-3.5 shrink-0" aria-hidden />
                            ) : (
                              <Plus className="size-3.5 shrink-0" aria-hidden />
                            )}
                            <span className="max-w-[14rem] truncate">{product.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        )}
      </section>

      {/* Parte 2: Categorias de interesse reais */}
      <section aria-labelledby="interests-heading" className="sol-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
              <Tag className="size-3.5" strokeWidth={2.2} aria-hidden />
              Categorias de interesse
            </span>
            <h2 id="interests-heading" className="mt-3 text-xl font-extrabold text-foreground">
              Escolha o que você mais procura.
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Suas escolhas ficam salvas neste navegador e filtram os achados sugeridos abaixo.
            </p>
          </div>

          {interestCategoryIds.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                onClearCategoryInterests();
                toast.success("Categorias de interesse limpas.");
              }}
              className="sol-pill-ghost text-xs"
            >
              Limpar seleção
            </button>
          ) : null}
        </div>

        {categoriesQuery.isPending ? (
          <div role="status" aria-busy="true" className="mt-5 flex flex-wrap gap-2">
            <span className="sr-only">Carregando categorias…</span>
            {[1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="h-11 w-28 animate-pulse rounded-full bg-secondary" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <p className="mt-5 text-sm text-muted-foreground">
            Nenhuma categoria disponível no momento.
          </p>
        ) : (
          <div
            className="mt-5 flex flex-wrap gap-2"
            role="group"
            aria-label="Categorias de interesse"
          >
            {categories.map((category) => {
              const selected = interestSet.has(category.id);
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    onToggleCategoryInterest(category.id);
                    toast.success(
                      selected
                        ? `${category.label} removida dos seus interesses.`
                        : `${category.label} adicionada aos seus interesses!`,
                    );
                  }}
                  className={cn("sol-chip text-xs sm:text-sm", selected && "sol-chip-active")}
                >
                  {selected ? <Check className="size-3.5 shrink-0" aria-hidden /> : null}
                  <span>{category.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {interestCategoryIds.length > 0 ? (
          <div className="mt-6 border-t border-border pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-foreground">
                Achados nas suas categorias escolhidas
              </p>
              <Link
                to="/ofertas"
                className="text-xs font-bold text-[var(--sol-strong)] hover:underline"
              >
                Ver catálogo completo
              </Link>
            </div>

            {matchingInterestProducts.length === 0 ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Ainda não há ofertas publicadas nessas categorias no catálogo atual.
              </p>
            ) : (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {matchingInterestProducts.map((product) => (
                  <li key={product.id}>
                    <Link
                      to="/ofertas/$slug"
                      params={{ slug: product.slug }}
                      className="flex items-center gap-3 rounded-2xl border border-border bg-secondary/40 p-3 transition-colors hover:border-primary/40 hover:bg-secondary/70"
                    >
                      <img
                        src={product.image}
                        alt=""
                        width={52}
                        height={52}
                        className="size-13 shrink-0 rounded-xl bg-card object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                          {product.category} · {product.store}
                        </p>
                        <p className="truncate text-sm font-bold text-foreground">{product.name}</p>
                        <p className="text-xs font-extrabold text-[var(--sol-strong)]">
                          {productPriceLabel(product)}
                        </p>
                      </div>
                      <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </section>

      <AccountConfirmDialog
        open={Boolean(pendingDeleteList)}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteList(null);
        }}
        title={
          pendingDeleteList ? `Excluir a lista "${pendingDeleteList.name}"?` : "Excluir lista?"
        }
        description="A lista será removida deste navegador. Seus favoritos salvos na conta continuam intactos."
        confirmLabel="Excluir lista"
        onConfirm={() => {
          if (!pendingDeleteList) return;
          const deletedName = pendingDeleteList.name;
          onDeleteList(pendingDeleteList.id);
          setPendingDeleteList(null);
          toast.success(`Lista "${deletedName}" excluída.`);
        }}
      />
    </div>
  );
}
