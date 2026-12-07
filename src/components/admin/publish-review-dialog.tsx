import * as Dialog from "@radix-ui/react-dialog";
/**
 * REVISÃO COMERCIAL E PUBLICAÇÃO ATÔMICA — CENTRAL DE OPERAÇÕES
 * ---------------------------------------------------------------------------
 * Concentra a conferência humana nos dados comerciais críticos, separa
 * "Confirmar conferência" de "Publicar na vitrine" e bloqueia publicação
 * enquanto houver pendências ou papel insuficiente (editor vs owner).
 */

import { useState, useRef, useEffect } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, Lock, ShieldCheck, X } from "lucide-react";

import { calculateDeterministicDiscount, formatCentsBRL } from "@/domain/admin/pricing";
import type { OfferReadinessReport } from "@/domain/admin/offer-validation";
import type {
  AdminOperatorContext,
  OfferDraftRecord,
  PublishedOfferRecord,
} from "@/domain/admin/types";
import { formatDateBR } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface ReviewChecklistState {
  priceChecked: boolean;
  referencePriceChecked: boolean;
  storeAndVariantChecked: boolean;
  availabilityChecked: boolean;
  destinationLinkChecked: boolean;
  imageRightsChecked: boolean;
  validityChecked: boolean;
  couponTermsChecked: boolean;
}

interface PublishReviewDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly draft: OfferDraftRecord;
  readonly existingPublicOffer?: PublishedOfferRecord | null;
  readonly readiness: OfferReadinessReport;
  readonly operator: AdminOperatorContext;
  readonly storeName: string;
  readonly categoryLabel: string;
  readonly onConfirmReview: (input: {
    sourceUrl: string;
    permissionReference: string;
    checks: ReviewChecklistState;
    notes: string;
    observedReviewMs?: number;
  }) => Promise<void>;
  readonly onPublish: () => Promise<void>;
  readonly busyAction: "review" | "publish" | null;
  readonly errorMessage: string | null;
}

export function PublishReviewDialog({
  open,
  onClose,
  draft,
  existingPublicOffer,
  readiness,
  operator,
  storeName,
  categoryLabel,
  onConfirmReview,
  onPublish,
  busyAction,
  errorMessage,
}: PublishReviewDialogProps) {
  const reviewStarted = useRef(Date.now());
  useEffect(() => {
    if (open) reviewStarted.current = Date.now();
  }, [open]);
  const p = draft.payload;
  const [checks, setChecks] = useState<ReviewChecklistState>({
    priceChecked: Boolean(draft.lastReview?.checkedConditions.priceChecked),
    referencePriceChecked: Boolean(draft.lastReview?.checkedConditions.referencePriceChecked),
    storeAndVariantChecked: Boolean(draft.lastReview?.checkedConditions.storeAndVariantChecked),
    availabilityChecked: Boolean(draft.lastReview?.checkedConditions.availabilityChecked),
    destinationLinkChecked: Boolean(draft.lastReview?.checkedConditions.destinationLinkChecked),
    imageRightsChecked: p.imageRightsConfirmed,
    validityChecked: Boolean(draft.lastReview?.checkedConditions.validityChecked),
    couponTermsChecked:
      !p.couponRequired || Boolean(draft.lastReview?.checkedConditions.couponTermsChecked),
  });
  const [notes, setNotes] = useState(draft.lastReview?.notes ?? "");

  if (!open) return null;

  const allChecked =
    checks.priceChecked &&
    checks.storeAndVariantChecked &&
    checks.availabilityChecked &&
    checks.destinationLinkChecked &&
    checks.imageRightsChecked &&
    checks.validityChecked &&
    (p.originalPrice === null || checks.referencePriceChecked) &&
    (!p.couponRequired || checks.couponTermsChecked);

  const isFree = p.priceMode === "free" || p.productType === "free";
  const discount = calculateDeterministicDiscount(p.originalPrice, p.currentPrice, p.priceMode);

  const checklistItems: { key: keyof ReviewChecklistState; label: string; required: boolean }[] = [
    {
      key: "priceChecked",
      label: isFree
        ? "Modalidade gratuita e eventuais cobranças futuras conferidas"
        : "Preço atual conferido diretamente na loja",
      required: true,
    },
    {
      key: "referencePriceChecked",
      label: "Preço anterior comprovado (ou deixado em branco quando ausente)",
      required: p.originalPrice !== null,
    },
    {
      key: "storeAndVariantChecked",
      label: "Loja, vendedor e variante (cor/tamanho/edição) conferidos",
      required: true,
    },
    {
      key: "availabilityChecked",
      label: "Disponibilidade real verificada no momento da conferência",
      required: true,
    },
    {
      key: "destinationLinkChecked",
      label: "Link de destino e link de afiliado testados e apontando para o item correto",
      required: true,
    },
    {
      key: "imageRightsChecked",
      label: "Imagem principal autorizada e coerente com o produto",
      required: true,
    },
    {
      key: "validityChecked",
      label: "Prazo de validade coerente e sem data inventada",
      required: true,
    },
    {
      key: "couponTermsChecked",
      label: p.couponRequired
        ? `Condição do cupom (${p.couponCodeHint || "informado"}) conferida`
        : "Condições promocionais e restrições conferidas",
      required: p.couponRequired,
    },
  ];

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-[2px]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="theme-solaris admin-pro fixed left-1/2 top-1/2 z-50 flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--sol-strong)]">
                Curadoria e publicação · Versão v{draft.version}
              </p>
              <Dialog.Title className="mt-0.5 text-lg font-semibold text-foreground">
                Revisão comercial da oferta
              </Dialog.Title>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar revisão"
              className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {/* Resumo comercial */}
            <div className="rounded-lg border border-border bg-background p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {storeName || "Loja pendente"} · {categoryLabel || "Sem categoria"}
                  </p>
                  <p className="mt-1 text-base font-semibold text-foreground">
                    {p.name || "Sem nome"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold tabular-nums text-foreground">
                    {isFree
                      ? "Gratuito"
                      : discount
                        ? formatCentsBRL(discount.currentCents)
                        : "Pendente"}
                  </p>
                  {discount?.hasValidReferencePrice && discount.originalCents !== null ? (
                    <p className="text-xs text-muted-foreground tabular-nums">
                      de {formatCentsBRL(discount.originalCents)} (-{discount.discountPercentage}%)
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-2.5 text-xs text-muted-foreground">
                <span>
                  Validade:{" "}
                  <strong className="text-foreground">
                    {p.expiresAt && Number.isFinite(Date.parse(p.expiresAt))
                      ? formatDateBR(p.expiresAt)
                      : "Não definida"}
                  </strong>
                </span>
                {p.destinationUrl ? (
                  <a
                    href={p.destinationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                  >
                    Conferir destino
                    <ExternalLink className="size-3" aria-hidden />
                  </a>
                ) : null}
              </div>
            </div>

            {/* Diferença em relação à oferta já publicada */}
            {existingPublicOffer ? (
              <div className="rounded-lg border border-accent/25 bg-accent/5 p-3.5 text-xs">
                <p className="font-semibold text-foreground">
                  Alteração sobre oferta publicada (v{existingPublicOffer.publicVersion})
                </p>
                <p className="mt-1 text-muted-foreground">
                  A versão pública atual continua intacta na vitrine até você aprovar e publicar
                  esta nova versão.
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg bg-card p-2">
                    <span className="block text-[0.6875rem] font-semibold text-muted-foreground">
                      Preço publicado atual
                    </span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {existingPublicOffer.payload.priceMode === "free"
                        ? "Gratuito"
                        : existingPublicOffer.payload.currentPrice !== null
                          ? `R$ ${existingPublicOffer.payload.currentPrice.toFixed(2)}`
                          : "—"}
                    </span>
                  </div>
                  <div className="rounded-lg bg-card p-2">
                    <span className="block text-[0.6875rem] font-semibold text-muted-foreground">
                      Novo preço no rascunho
                    </span>
                    <span className="font-semibold text-[var(--sol-strong)] tabular-nums">
                      {isFree
                        ? "Gratuito"
                        : p.currentPrice !== null
                          ? `R$ ${p.currentPrice.toFixed(2)}`
                          : "—"}
                    </span>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Bloqueios */}
            {readiness.blockers.length > 0 ? (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/8 p-4 text-xs"
              >
                <p className="flex items-center gap-1.5 font-semibold text-destructive">
                  <AlertTriangle className="size-4 shrink-0" aria-hidden />
                  {readiness.blockers.length} pendência(s) bloqueiam a publicação
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-foreground">
                  {readiness.blockers.map((b, idx) => (
                    <li key={`${b.field}-${idx}`}>{b.message}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Checklist humano */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
                  Conferência humana obrigatória
                </h3>
                {readiness.hasValidReviewForCurrentVersion ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-saving/12 px-2.5 py-0.5 text-xs font-semibold text-saving">
                    <ShieldCheck className="size-3.5" aria-hidden />
                    Conferido para v{draft.version}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                A verificação fica vinculada à versão exata v{draft.version}. Qualquer alteração
                comercial posterior exigirá nova conferência.
              </p>

              <div className="mt-3 space-y-2">
                {checklistItems.map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-background px-3 py-2.5 text-xs font-medium text-foreground hover:bg-secondary/70"
                  >
                    <input
                      type="checkbox"
                      checked={checks[item.key]}
                      onChange={(e) =>
                        setChecks((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                      className="mt-0.5 size-4 accent-[var(--sol)]"
                    />
                    <span>
                      {item.label}
                      {item.required ? (
                        <span className="ml-1 text-[var(--sol-strong)]">*</span>
                      ) : null}
                    </span>
                  </label>
                ))}
              </div>

              <div className="mt-3">
                <label
                  htmlFor="review-notes"
                  className="block text-xs font-semibold text-foreground"
                >
                  Observação da conferência (opcional, privada)
                </label>
                <input
                  id="review-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex.: Conferido no carrinho com entrega para SP, estoque normal"
                  className="mt-1 h-10 w-full rounded-lg border border-input bg-card px-3 text-xs text-foreground"
                />
              </div>
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-semibold text-destructive"
              >
                {errorMessage}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-secondary/40 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-9 items-center rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground hover:bg-secondary/70"
            >
              Voltar ao editor
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              {!readiness.hasValidReviewForCurrentVersion ? (
                <button
                  type="button"
                  disabled={!allChecked || readiness.blockers.length > 0 || busyAction !== null}
                  onClick={() =>
                    void onConfirmReview({
                      sourceUrl: p.sourceUrl,
                      permissionReference: p.permissionReference,
                      checks,
                      notes,
                      observedReviewMs: Math.min(14_400_000, Date.now() - reviewStarted.current),
                    })
                  }
                  className={cn(
                    "inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-ink px-4 text-xs font-semibold text-white transition-opacity",
                    (!allChecked || readiness.blockers.length > 0 || busyAction !== null) &&
                      "cursor-not-allowed opacity-50",
                  )}
                >
                  <ShieldCheck className="size-4" aria-hidden />
                  {busyAction === "review"
                    ? "Registrando conferência…"
                    : "1. Confirmar conferência"}
                </button>
              ) : null}

              {operator.canPublish ? (
                <button
                  type="button"
                  disabled={!readiness.readyToPublish || busyAction !== null}
                  onClick={() => void onPublish()}
                  className={cn(
                    "inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity",
                    (!readiness.readyToPublish || busyAction !== null) &&
                      "cursor-not-allowed opacity-50",
                  )}
                >
                  <CheckCircle2 className="size-4" aria-hidden />
                  {busyAction === "publish"
                    ? "Publicando oferta…"
                    : existingPublicOffer
                      ? "Publicar nova versão"
                      : operator.mode === "local-sandbox"
                        ? "2. Publicar na vitrine (simulação local)"
                        : "2. Publicar na vitrine"}
                </button>
              ) : (
                <span className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-muted-foreground">
                  <Lock className="size-3.5" aria-hidden />
                  Publicação restrita à Gestora (Owner)
                </span>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
