import { Coins, ExternalLink, Store as StoreIcon } from "lucide-react";
import { toast } from "sonner";

import { calculateSavings } from "@/domain/products/product-rules";
import { formatBRL, formatCreditsLabel } from "@/lib/format";
import type { Product } from "@/types";

import { ConfirmDialog } from "./confirm-dialog";

export interface RedeemProductModalProps {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Mensagem exibida após a confirmação. Permite que a página de detalhe
   * comunique o estágio da integração sem duplicar o modal.
   */
  confirmationMessage?: string;
}

/**
 * Confirmação de resgate de produto.
 * Nesta etapa NÃO desconta créditos e NÃO redireciona — apenas antecipa o fluxo.
 */
export function RedeemProductModal({
  product,
  open,
  onOpenChange,
  confirmationMessage = "Simulação concluída. Nenhum crédito foi debitado e nenhuma loja foi aberta.",
}: RedeemProductModalProps) {
  const credits = product?.creditsRequired ?? 1;
  const savings = product ? calculateSavings(product.originalPrice, product.currentPrice) : 0;

  function handleContinue() {
    onOpenChange(false);
    toast(confirmationMessage);
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Simular resgate"
      description={
        <>
          Esta demonstração usa{" "}
          <strong className="font-semibold text-foreground">{formatCreditsLabel(credits)}</strong>{" "}
          ilustrativos. Nenhum crédito é debitado e nenhum redirecionamento é feito.
        </>
      }
      summary={
        product ? (
          <div className="space-y-4">
            {/* Identificação da oferta: imagem em proporção fixa + nome e loja. */}
            <div className="flex gap-4 rounded-2xl bg-secondary p-3">
              <img
                src={product.image}
                alt={`Foto ilustrativa: ${product.name}`}
                loading="lazy"
                decoding="async"
                width={160}
                height={160}
                className="aspect-square h-20 w-20 shrink-0 rounded-xl object-cover object-center"
              />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-bold leading-snug text-foreground">
                  {product.name}
                </p>
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <StoreIcon
                    className="h-3.5 w-3.5 shrink-0 text-primary"
                    strokeWidth={2}
                    aria-hidden
                  />
                  <span className="truncate">{product.store}</span>
                </p>
              </div>
            </div>

            {/* Resumo financeiro: lista de definição para leitores de tela. */}
            <dl className="space-y-2 rounded-2xl bg-secondary px-4 py-3.5 text-xs">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Preço anterior</dt>
                <dd className="text-muted-foreground line-through">
                  {formatBRL(product.originalPrice)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Preço atual</dt>
                <dd className="text-xl font-extrabold leading-none tracking-[-0.03em] text-foreground">
                  {formatBRL(product.currentPrice)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-border pt-2">
                <dt className="text-muted-foreground">Desconto</dt>
                <dd className="font-bold text-primary">-{product.discountPercentage}%</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="font-semibold text-foreground">Você economiza</dt>
                <dd className="font-bold text-saving">{formatBRL(savings)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-border pt-2">
                <dt className="text-muted-foreground">Créditos necessários</dt>
                <dd className="inline-flex items-center gap-1.5 font-bold text-foreground">
                  <Coins
                    className="h-3.5 w-3.5 shrink-0 text-primary"
                    strokeWidth={2.2}
                    aria-hidden
                  />
                  {formatCreditsLabel(product.creditsRequired)}
                </dd>
              </div>
            </dl>

            {/* Aviso de redirecionamento externo. */}
            <p className="flex items-start gap-2 rounded-2xl bg-primary/10 px-4 py-3 text-xs leading-relaxed text-foreground">
              <ExternalLink
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                strokeWidth={2}
                aria-hidden
              />
              <span>Para consultar preços atuais, pesquise o produto diretamente na loja.</span>
            </p>
          </div>
        ) : null
      }
      confirmLabel="Continuar"
      onConfirm={handleContinue}
    />
  );
}
