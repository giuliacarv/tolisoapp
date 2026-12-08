import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Bell,
  Check,
  CheckCircle2,
  FolderHeart,
  LoaderCircle,
  Mail,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { emailChangeSchema } from "@/domain/account";
import { parseBRLInput, priceTargetValueSchema, type UserCustomList } from "@/domain/account-tools";
import { productPriceLabel } from "@/domain/products/price-label";
import { useHydrated } from "@/hooks/use-hydrated";
import { accountErrorMessage } from "@/lib/account-feedback";
import { formatBRL } from "@/lib/format";
import { requestEmailChange } from "@/services/account-service";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

export interface PriceTargetDialogProps {
  readonly product: Product | null;
  readonly currentTargetPrice?: number;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onSave: (productId: string, targetPrice: number) => void;
  readonly onRemove?: (productId: string) => void;
}

/**
 * Modal Solaris para definir ou editar a meta de preço de um produto específico.
 */
export function PriceTargetDialog({
  product,
  currentTargetPrice,
  open,
  onOpenChange,
  onSave,
  onRemove,
}: PriceTargetDialogProps) {
  const [rawValue, setRawValue] = useState("");
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!open || !product) return;
    const initial =
      currentTargetPrice ??
      (product.currentPrice > 0
        ? Math.max(1, Math.round(product.currentPrice * 0.9 * 100) / 100)
        : 0);
    setRawValue(initial > 0 ? initial.toFixed(2).replace(".", ",") : "");
    setError(undefined);
  }, [open, product, currentTargetPrice]);

  if (!product) return null;

  const suggestions =
    product.priceMode !== "free" && product.currentPrice > 1
      ? [
          { label: "-10%", value: Math.round(product.currentPrice * 0.9 * 100) / 100 },
          { label: "-20%", value: Math.round(product.currentPrice * 0.8 * 100) / 100 },
          { label: "-30%", value: Math.round(product.currentPrice * 0.7 * 100) / 100 },
        ].filter((item) => item.value > 0)
      : [];

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!product) return;
    const parsedNumber = parseBRLInput(rawValue);
    if (parsedNumber === null) {
      setError("Informe um valor em reais válido (ex.: 149,90).");
      return;
    }
    const validated = priceTargetValueSchema.safeParse(parsedNumber);
    if (!validated.success) {
      setError(validated.error.issues[0]?.message ?? "Valor inválido.");
      return;
    }
    onSave(product.id, validated.data);
    toast.success(`Meta de preço salva: ${formatBRL(validated.data)}.`);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-solaris sol-inner-page max-w-md rounded-[2rem] border border-border bg-card p-6 text-foreground shadow-float sm:p-7">
        <DialogHeader className="text-left">
          <span className="mb-3 inline-grid size-11 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
            <Bell className="size-5" strokeWidth={2.2} aria-hidden />
          </span>
          <DialogTitle className="text-xl font-extrabold tracking-[-0.02em] text-foreground">
            {currentTargetPrice ? "Editar meta de preço" : "Definir meta de preço"}
          </DialogTitle>
          <DialogDescription className="pt-1 text-sm leading-relaxed text-muted-foreground">
            Compare automaticamente com o valor do catálogo. A meta fica salva neste navegador.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-3 rounded-2xl border border-border bg-secondary/55 p-3">
          <img
            src={product.image}
            alt=""
            width={52}
            height={52}
            className="size-13 shrink-0 rounded-xl bg-card object-cover"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-foreground">{product.name}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {product.store} · Atual:{" "}
              <strong className="font-bold text-foreground">{productPriceLabel(product)}</strong>
            </p>
          </div>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="price-target-input" className="block text-sm font-bold text-foreground">
              Quanto você quer pagar (R$)
            </label>
            <input
              id="price-target-input"
              inputMode="decimal"
              value={rawValue}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "price-target-error" : "price-target-hint"}
              onChange={(event) => {
                setRawValue(event.target.value);
                setError(undefined);
              }}
              placeholder="Ex.: 199,90"
              className="mt-2 min-h-12 w-full rounded-2xl border border-border bg-background px-4 text-base font-bold text-foreground"
            />
            {error ? (
              <p
                id="price-target-error"
                role="alert"
                className="mt-1.5 text-xs font-semibold text-destructive"
              >
                {error}
              </p>
            ) : (
              <p id="price-target-hint" className="mt-1.5 text-xs text-muted-foreground">
                Avisos automáticos por e-mail ainda estão em preparação; o painel mostra quando a
                meta for atingida.
              </p>
            )}
          </div>

          {suggestions.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground">Sugestões:</span>
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion.label}
                  type="button"
                  onClick={() => {
                    setRawValue(suggestion.value.toFixed(2).replace(".", ","));
                    setError(undefined);
                  }}
                  className="sol-chip min-h-9 px-3 text-xs"
                >
                  {suggestion.label} ({formatBRL(suggestion.value)})
                </button>
              ))}
            </div>
          ) : null}

          <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-between sm:space-x-0">
            {currentTargetPrice && onRemove ? (
              <button
                type="button"
                onClick={() => {
                  onRemove(product.id);
                  toast.success("Meta de preço removida.");
                  onOpenChange(false);
                }}
                className="sol-pill-ghost w-full text-xs hover:border-destructive hover:text-destructive sm:w-auto"
              >
                <Trash2 className="size-3.5" aria-hidden />
                Remover meta
              </button>
            ) : (
              <span className="hidden sm:block" />
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="sol-pill-ghost w-full text-sm sm:w-auto"
              >
                Cancelar
              </button>
              <button type="submit" className="sol-pill w-full text-sm sm:w-auto">
                Salvar meta
              </button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export interface AddToListDialogProps {
  readonly product: Product | null;
  readonly lists: readonly UserCustomList[];
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onToggleProduct: (listId: string, productId: string) => boolean;
  readonly onCreateList: (
    name: string,
  ) =>
    | { readonly ok: true; readonly list: UserCustomList }
    | { readonly ok: false; readonly error: string };
}

/**
 * Modal rápido para organizar um produto em listas personalizadas da conta.
 */
export function AddToListDialog({
  product,
  lists,
  open,
  onOpenChange,
  onToggleProduct,
  onCreateList,
}: AddToListDialogProps) {
  const [newListName, setNewListName] = useState("");
  const [createError, setCreateError] = useState<string>();

  if (!product) return null;

  function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!product) return;
    const result = onCreateList(newListName);
    if (!result.ok) {
      setCreateError(result.error);
      return;
    }
    onToggleProduct(result.list.id, product.id);
    setNewListName("");
    setCreateError(undefined);
    toast.success(`Produto adicionado à lista "${result.list.name}".`);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-solaris sol-inner-page max-w-md rounded-[2rem] border border-border bg-card p-6 text-foreground shadow-float sm:p-7">
        <DialogHeader className="text-left">
          <span className="mb-3 inline-grid size-11 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
            <FolderHeart className="size-5" strokeWidth={2.2} aria-hidden />
          </span>
          <DialogTitle className="text-xl font-extrabold tracking-[-0.02em] text-foreground">
            Organizar em listas
          </DialogTitle>
          <DialogDescription className="pt-1 text-sm leading-relaxed text-muted-foreground">
            Escolha em quais coleções guardar{" "}
            <strong className="text-foreground">{product.name}</strong>.
          </DialogDescription>
        </DialogHeader>

        {lists.length > 0 ? (
          <ul className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {lists.map((list) => {
              const included = list.productIds.includes(product.id);
              return (
                <li key={list.id}>
                  <button
                    type="button"
                    aria-pressed={included}
                    onClick={() => {
                      const nextIncluded = onToggleProduct(list.id, product.id);
                      toast.success(
                        nextIncluded
                          ? `Adicionado à lista "${list.name}".`
                          : `Removido da lista "${list.name}".`,
                      );
                    }}
                    className={cn(
                      "flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left transition-colors",
                      included
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border bg-secondary/45 text-foreground hover:border-primary/40",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold">{list.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {list.productIds.length} {list.productIds.length === 1 ? "item" : "itens"}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-full border",
                        included
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card",
                      )}
                    >
                      {included ? <Check className="size-3.5" strokeWidth={2.6} /> : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-2xl bg-secondary/60 p-4 text-xs leading-relaxed text-muted-foreground">
            Você ainda não criou nenhuma lista. Crie a primeira abaixo e o produto já entra nela.
          </p>
        )}

        <form noValidate onSubmit={handleCreate} className="border-t border-border pt-4">
          <label htmlFor="quick-new-list" className="block text-xs font-bold text-foreground">
            Criar nova lista
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="quick-new-list"
              type="text"
              maxLength={50}
              value={newListName}
              aria-invalid={Boolean(createError)}
              onChange={(event) => {
                setNewListName(event.target.value);
                setCreateError(undefined);
              }}
              placeholder="Ex.: Casa, Presentes, Tech…"
              className="min-h-11 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-sm text-foreground"
            />
            <button type="submit" className="sol-pill shrink-0 px-4 text-xs sm:text-sm">
              <Plus className="size-4 shrink-0" aria-hidden />
              Criar
            </button>
          </div>
          {createError ? (
            <p role="alert" className="mt-1.5 text-xs font-semibold text-destructive">
              {createError}
            </p>
          ) : null}
        </form>
      </DialogContent>
    </Dialog>
  );
}

export interface EmailChangeDialogProps {
  readonly currentEmail: string;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/**
 * Modal real de solicitação de troca de e-mail via função de servidor POST
 * e confirmação oficial do Supabase Auth.
 */
export function EmailChangeDialog({ currentEmail, open, onOpenChange }: EmailChangeDialogProps) {
  const hydrated = useHydrated();
  const [nextEmail, setNextEmail] = useState("");
  const [fieldError, setFieldError] = useState<string>();

  const mutation = useMutation({
    mutationFn: (email: string) =>
      requestEmailChange({ data: { email }, signal: AbortSignal.timeout(30000) }),
    onSuccess: () => {
      setNextEmail("");
    },
  });

  useEffect(() => {
    if (!open) {
      setFieldError(undefined);
      mutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => (!mutation.isPending ? onOpenChange(nextOpen) : null)}
    >
      <DialogContent className="theme-solaris sol-inner-page max-w-md rounded-[2rem] border border-border bg-card p-6 text-foreground shadow-float sm:p-7">
        <DialogHeader className="text-left">
          <span className="mb-3 inline-grid size-11 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
            <Mail className="size-5" strokeWidth={2.2} aria-hidden />
          </span>
          <DialogTitle className="text-xl font-extrabold tracking-[-0.02em] text-foreground">
            Alterar e-mail de acesso
          </DialogTitle>
          <DialogDescription className="pt-1 text-sm leading-relaxed text-muted-foreground">
            Enviaremos uma confirmação para validar o novo endereço antes de concluir a alteração.
          </DialogDescription>
        </DialogHeader>

        <form
          method="post"
          noValidate
          aria-busy={!hydrated || mutation.isPending}
          onSubmit={(event) => {
            event.preventDefault();
            if (mutation.isPending) return;
            const parsed = emailChangeSchema.safeParse({ email: nextEmail });
            if (!parsed.success) {
              setFieldError(parsed.error.issues[0]?.message ?? "Informe um e-mail válido.");
              return;
            }
            if (parsed.data.email.toLowerCase() === currentEmail.toLowerCase()) {
              setFieldError("Informe um e-mail diferente do atual.");
              return;
            }
            setFieldError(undefined);
            mutation.reset();
            mutation.mutate(parsed.data.email);
          }}
        >
          <fieldset disabled={!hydrated || mutation.isPending} className="space-y-4">
            <div className="rounded-2xl bg-secondary/65 px-4 py-3 text-xs">
              <span className="font-bold text-muted-foreground">E-mail atual</span>
              <p className="mt-0.5 break-all font-semibold text-foreground">{currentEmail}</p>
            </div>

            <div>
              <label
                htmlFor="change-email-input"
                className="block text-sm font-bold text-foreground"
              >
                Novo e-mail
              </label>
              <input
                id="change-email-input"
                type="email"
                required
                autoComplete="email"
                maxLength={255}
                value={nextEmail}
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? "change-email-error" : undefined}
                onChange={(event) => {
                  setNextEmail(event.target.value);
                  setFieldError(undefined);
                  mutation.reset();
                }}
                placeholder="novo-email@exemplo.com"
                className="mt-2 min-h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm font-medium text-foreground"
              />
              {fieldError ? (
                <p
                  id="change-email-error"
                  role="alert"
                  className="mt-1.5 text-xs font-semibold text-destructive"
                >
                  {fieldError}
                </p>
              ) : null}
            </div>

            {mutation.error ? (
              <p
                role="alert"
                className="rounded-2xl border border-destructive/25 bg-destructive/5 p-3.5 text-xs font-semibold text-destructive"
              >
                {accountErrorMessage(
                  mutation.error,
                  "Não foi possível solicitar a troca de e-mail. Tente novamente.",
                )}
              </p>
            ) : null}

            {mutation.isSuccess ? (
              <p
                role="status"
                className="flex items-start gap-2 rounded-2xl border border-[oklch(0.55_0.13_158/0.3)] bg-[oklch(0.55_0.13_158/0.1)] p-3.5 text-xs font-semibold text-[oklch(0.38_0.12_158)]"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  Solicitação enviada para <strong>{mutation.data.pendingEmail}</strong>. Confira
                  sua caixa de entrada (e o e-mail atual, se solicitado) para confirmar a alteração.
                </span>
              </p>
            ) : null}

            <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:space-x-0">
              <button
                type="button"
                disabled={mutation.isPending}
                onClick={() => onOpenChange(false)}
                className="sol-pill-ghost w-full text-sm sm:w-auto"
              >
                Fechar
              </button>
              <button
                type="submit"
                disabled={mutation.isPending}
                aria-busy={mutation.isPending}
                className="sol-pill w-full text-sm sm:w-auto"
              >
                {mutation.isPending ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : null}
                {mutation.isPending ? "Enviando…" : "Solicitar alteração"}
              </button>
            </DialogFooter>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
