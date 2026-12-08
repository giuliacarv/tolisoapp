import { useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAdminOutlet } from "./admin-context";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { createManualDraft } from "@/services/admin-service";
import { suggestAffiliateStore } from "@/domain/admin/affiliates";
import { offerDraftPayloadSchema } from "@/domain/admin/offer-validation";
import { isSafeHttpsUrl } from "@/domain/catalog-links";
import { cn } from "@/lib/utils";

/** Manual entry never fetches the URL or treats supplied values as verified. */
export function ManualDraftDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { snapshot, refresh } = useAdminOutlet();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [storeId, setStoreId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const suggestedStore = suggestAffiliateStore(sourceUrl, snapshot.stores);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invalidField, setInvalidField] = useState<"name" | "price" | "sourceUrl" | null>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const priceInput = useRef<HTMLInputElement>(null);
  const sourceInput = useRef<HTMLInputElement>(null);
  // Freeze the request on submit: a lost response must retry the same operation.
  const attempt = useRef<Parameters<typeof createManualDraft>[0] | null>(null);
  const savedId = useRef<string | null>(null);
  const submitting = useRef(false);

  function rejectField(field: "name" | "price" | "sourceUrl") {
    setError("Informe o nome, um preço válido ou vazio e um link HTTPS válido ou vazio.");
    setInvalidField(field);
    if (field === "name") nameInput.current?.focus();
    if (field === "price") priceInput.current?.focus();
    if (field === "sourceUrl") sourceInput.current?.focus();
  }

  function clearFieldFeedback() {
    setError(null);
    setInvalidField(null);
  }

  async function submit() {
    if (submitting.current) return;
    const numericPrice = price.trim() === "" ? null : Number(price.replace(",", "."));
    if (!attempt.current) {
      const parsed = offerDraftPayloadSchema.partial().safeParse({
        name: name.trim(),
        storeId,
        categoryId,
        currentPrice: numericPrice,
        sourceUrl: sourceUrl.trim(),
        destinationUrl: sourceUrl.trim(),
      });
      if (!name.trim()) {
        rejectField("name");
        return;
      }
      if (!parsed.success) {
        const firstInvalid = parsed.error.issues[0]?.path[0];
        rejectField(firstInvalid === "currentPrice" ? "price" : "name");
        return;
      }
      if (sourceUrl.trim() && !isSafeHttpsUrl(sourceUrl.trim())) {
        rejectField("sourceUrl");
        return;
      }
      attempt.current = { data: { requestId: crypto.randomUUID(), initialPayload: parsed.data } };
    }
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      if (!savedId.current) {
        const result = await createManualDraft(attempt.current);
        if (result.kind !== "ok") {
          // A definitive rejection did not create a draft; allow corrections.
          attempt.current = null;
          setError(result.message);
          return;
        }
        savedId.current = result.data.id;
      }
      await refresh();
      await navigate({ to: "/admin/ofertas/$id", params: { id: savedId.current } });
      onOpenChange(false);
    } catch {
      setError(
        "Não foi possível concluir a abertura. Seus dados foram preservados. Tente novamente para retomar o mesmo cadastro.",
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const inputClass =
    "mt-1 min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground";
  const fieldClass = (field: "name" | "price" | "sourceUrl") =>
    cn(inputClass, invalidField === field && "border-destructive");
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl sm:rounded-xl">
        <DialogTitle>Novo rascunho manual</DialogTitle>
        <DialogDescription>
          Comece pelo nome. Os demais campos podem ser preenchidos depois. Salvar não publica a
          oferta.
        </DialogDescription>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <fieldset
            disabled={busy || attempt.current !== null}
            className="space-y-4 disabled:opacity-70"
          >
            <div>
              <label htmlFor="manual-name" className="text-sm font-semibold">
                Nome do produto *
              </label>
              <input
                id="manual-name"
                ref={nameInput}
                required
                maxLength={240}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFieldFeedback();
                }}
                aria-invalid={invalidField === "name"}
                aria-describedby={invalidField === "name" ? "manual-error" : undefined}
                className={fieldClass("name")}
              />
            </div>
            <div>
              <label htmlFor="manual-store" className="text-sm font-semibold">
                Loja
              </label>
              <select
                id="manual-store"
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                className={inputClass}
              >
                <option value="">Preencher depois</option>
                {snapshot.stores
                  .filter((s) => s.active)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label htmlFor="manual-category" className="text-sm font-semibold">
                Categoria
              </label>
              <select
                id="manual-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={inputClass}
              >
                <option value="">Preencher depois</option>
                {snapshot.categories
                  .filter((c) => c.active)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label htmlFor="manual-price" className="text-sm font-semibold">
                Preço atual (R$)
              </label>
              <input
                id="manual-price"
                ref={priceInput}
                inputMode="decimal"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  clearFieldFeedback();
                }}
                aria-invalid={invalidField === "price"}
                aria-describedby={invalidField === "price" ? "manual-error" : undefined}
                className={fieldClass("price")}
              />
            </div>
            <div>
              <label htmlFor="manual-source" className="text-sm font-semibold">
                Link original do produto
              </label>
              <input
                id="manual-source"
                ref={sourceInput}
                type="url"
                maxLength={2000}
                value={sourceUrl}
                onChange={(e) => {
                  setSourceUrl(e.target.value);
                  clearFieldFeedback();
                }}
                aria-invalid={invalidField === "sourceUrl"}
                aria-describedby={invalidField === "sourceUrl" ? "manual-error" : undefined}
                className={fieldClass("sourceUrl")}
              />
            </div>
            {suggestedStore && suggestedStore.id !== storeId ? (
              <button
                type="button"
                className="text-xs font-semibold text-primary underline"
                onClick={() => setStoreId(suggestedStore.id)}
              >
                Selecionar {suggestedStore.name}
              </button>
            ) : null}
          </fieldset>
          {error ? (
            <p id="manual-error" role="alert" className="mt-4 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={busy}
            className="mt-5 min-h-11 w-full rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {busy ? "Salvando…" : "Salvar e continuar no editor"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
