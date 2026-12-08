/**
 * PRÉVIA PRIVADA INTEGRADA AO EDITOR (REUTILIZA `SolProductCard`)
 * ---------------------------------------------------------------------------
 * Permite à Graziela ver exatamente como a oferta aparecerá na vitrine pública
 * do tema Solaris, sempre com selo persistente de "Prévia privada".
 */

import { useState } from "react";
import { Check, Eye, ExternalLink, ShieldCheck, Tag } from "lucide-react";

import { SolProductCard } from "@/components/home3/sol-product-card";
import { mapDraftToPreviewProduct } from "@/domain/admin/preview-mapper";
import { calculateDeterministicDiscount, formatCentsBRL } from "@/domain/admin/pricing";
import type { OfferDraftRecord } from "@/domain/admin/types";
import { formatDateBR } from "@/lib/format";
import { cn } from "@/lib/utils";

interface OfferPreviewPanelProps {
  readonly draft: OfferDraftRecord;
  readonly storeName: string;
  readonly categoryLabel: string;
}

export function OfferPreviewPanel({ draft, storeName, categoryLabel }: OfferPreviewPanelProps) {
  const [view, setView] = useState<"card" | "detail">("card");
  const previewProduct = mapDraftToPreviewProduct(draft, { storeName, categoryLabel });
  const p = draft.payload;
  const isFree = p.priceMode === "free" || p.productType === "free";
  const discount = calculateDeterministicDiscount(p.originalPrice, p.currentPrice, p.priceMode);

  return (
    <section
      aria-label="Prévia privada da oferta"
      className="rounded-lg border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-foreground">
            <Eye className="size-3.5 text-[var(--sol-strong)]" aria-hidden />
            Prévia privada
          </span>
          {draft.publicId ? (
            <span className="text-[0.7rem] font-semibold text-muted-foreground">
              Alteração em rascunho
            </span>
          ) : null}
        </div>

        <div
          role="tablist"
          aria-label="Formato da prévia"
          className="inline-flex rounded-lg border border-border bg-secondary/60 p-0.5 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === "card"}
            onClick={() => setView("card")}
            className={cn(
              "rounded-md px-2.5 py-1 font-semibold transition-colors",
              view === "card"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Cartão
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "detail"}
            onClick={() => setView("detail")}
            className={cn(
              "rounded-md px-2.5 py-1 font-semibold transition-colors",
              view === "detail"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Detalhes
          </button>
        </div>
      </div>

      <p className="mt-2.5 text-[0.75rem] leading-relaxed text-muted-foreground">
        Visualização interna com os componentes públicos Solaris. Nenhum visitante vê este rascunho
        até a publicação explícita.
      </p>

      {view === "card" ? (
        <div className="mt-4 rounded-xl bg-background p-3.5">
          <div className="pointer-events-none select-none">
            <SolProductCard
              product={previewProduct}
              onDetails={() => {}}
              hideDiscountBadge={!discount?.hasValidReferencePrice}
            />
          </div>
          {isFree ? (
            <div className="mt-3 rounded-lg border border-saving/25 bg-saving/10 px-3 py-2 text-xs font-semibold text-saving">
              Modalidade gratuita:{" "}
              {p.freeOfferKind === "free_forever"
                ? "Gratuito definitivo (R$ 0,00)"
                : p.freeOfferKind === "free_trial"
                  ? "Teste gratuito (pode haver cobrança posterior)"
                  : p.freeOfferKind === "freemium"
                    ? "Freemium (plano base gratuito)"
                    : p.freeOfferKind === "free_with_subscription"
                      ? "Gratuito para assinantes"
                      : "Classificação gratuita pendente"}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="mt-4 space-y-3 rounded-xl bg-background p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {storeName || "Loja pendente"} · {categoryLabel || "Sem categoria"}
            </span>
            {draft.lastReview?.draftVersion === draft.version ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-saving/12 px-2 py-0.5 text-xs font-semibold text-saving">
                <ShieldCheck className="size-3.5" aria-hidden />
                Conferido
              </span>
            ) : null}
          </div>

          <h3 className="text-base font-semibold leading-snug text-foreground">
            {p.name || "Produto em preenchimento"}
          </h3>

          {p.variant || p.brand ? (
            <p className="text-xs text-muted-foreground">
              {[p.brand, p.model, p.variant].filter(Boolean).join(" · ")}
            </p>
          ) : null}

          <div className="rounded-lg border border-border bg-card p-3">
            {isFree ? (
              <p className="text-lg font-semibold text-saving">Gratuito</p>
            ) : discount ? (
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-xl font-semibold tabular-nums text-foreground">
                  {formatCentsBRL(discount.currentCents)}
                </span>
                {discount.hasValidReferencePrice && discount.originalCents !== null ? (
                  <>
                    <span className="text-xs text-muted-foreground line-through tabular-nums">
                      {formatCentsBRL(discount.originalCents)}
                    </span>
                    <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                      -{discount.discountPercentage}%
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground">Sem preço de referência</span>
                )}
              </div>
            ) : (
              <p className="text-sm font-semibold text-muted-foreground">Preço pendente</p>
            )}

            {p.couponRequired || p.couponCodeHint ? (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--sol-strong)]">
                <Tag className="size-3.5 shrink-0" aria-hidden />
                {p.couponRequired ? "Preço condicionado ao cupom: " : "Cupom relacionado: "}
                <span className="font-mono">{p.couponCodeHint || "a informar"}</span>
              </p>
            ) : null}

            {p.installmentsInfo ? (
              <p className="mt-1 text-xs text-muted-foreground">{p.installmentsInfo}</p>
            ) : null}
            {p.productType === "physical" && (p.freeShipping || p.shippingInfo) ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {p.freeShipping ? "Frete grátis" : p.shippingInfo}
              </p>
            ) : null}
            {p.productType === "digital" && p.accessOrLicenseTerms ? (
              <p className="mt-1 text-xs text-muted-foreground">
                Acesso/licença: {p.accessOrLicenseTerms}
              </p>
            ) : null}
            {p.productType === "subscription" && p.subscriptionBillingCycle ? (
              <p className="mt-1 text-xs text-muted-foreground">
                Assinatura: {p.subscriptionBillingCycle}
                {p.subscriptionRenewalNotice ? ` — ${p.subscriptionRenewalNotice}` : ""}
              </p>
            ) : null}
          </div>

          {p.highlights.length > 0 ? (
            <ul className="space-y-1 text-xs text-foreground">
              {p.highlights.map((item, idx) => (
                <li key={`${item}-${idx}`} className="flex items-start gap-1.5">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-saving" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : null}

          <dl className="space-y-1 border-t border-border pt-2.5 text-xs text-muted-foreground">
            <div className="flex justify-between gap-2">
              <dt>Validade informada</dt>
              <dd className="font-semibold text-foreground">
                {p.expiresAt && Number.isFinite(Date.parse(p.expiresAt))
                  ? formatDateBR(p.expiresAt)
                  : "Não definida"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Destino</dt>
              <dd className="inline-flex items-center gap-1 font-semibold text-foreground">
                {p.affiliateUrl
                  ? "Link comissionado"
                  : p.destinationUrl
                    ? "Link direto da loja"
                    : "Pendente"}
                {p.affiliateUrl || p.destinationUrl ? (
                  <ExternalLink className="size-3" aria-hidden />
                ) : null}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </section>
  );
}
