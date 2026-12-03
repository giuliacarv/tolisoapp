import { useCallback, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  CalendarX2,
  Clock3,
  Coins,
  SearchX,
  Store as StoreIcon,
  Tag,
  Ticket,
} from "lucide-react";

import { RedeemCouponModal } from "@/components/home/coupon-redeem-dialog";
import { Shell, SolHeading, SolPageShell } from "@/components/home3/shell";
import { SolCouponCard, SolCouponCardSkeleton } from "@/components/home3/sol-coupon-card";
import {
  COUPON_REDEMPTION_COST,
  formatDiscountLabel,
  getCouponStatus,
  maskCouponCode,
} from "@/domain/coupons/coupon-rules";
import { useResource } from "@/hooks/use-async-resource";
import { formatBRL, formatCreditsLabel, formatDateBR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { couponQueries } from "@/services";
import { hasLiveCatalog } from "@/services/live-catalog-source";
import type { Coupon, CouponStatus } from "@/types";

import { SITE_URL } from "@/config/site";

/** Mensagem exibida após o encerramento da simulação demonstrativa. */
const REDEEM_CONFIRMATION_MESSAGE =
  "Simulação concluída. Nenhum crédito foi debitado e nenhum código foi liberado.";

const CHANGE_NOTICE =
  "Cupons podem ser alterados ou encerrados pelas lojas sem aviso prévio. Consulte as condições antes de concluir sua compra.";
const DEMO_NOTICE = "Este cupom é apenas um exemplo e não representa um benefício ativo na loja.";

const LIVE_NOTICE =
  "O catálogo público não armazena o código. Confira na loja se o benefício é aplicado automaticamente ou exige um código.";

const DISCOUNT_TYPE_LABEL: Record<Coupon["discountType"], string> = {
  percentage: "Percentual",
  fixed: "Valor fixo",
  shipping: "Frete",
  special: "Especial",
};

const STATUS_META: Record<
  CouponStatus,
  { label: string; className: string; icon: typeof BadgeCheck; message: string }
> = {
  validated: {
    label: "Validado",
    className: "bg-saving/10 text-saving",
    icon: BadgeCheck,
    message: "Cupom conferido pela curadoria na data da última verificação.",
  },
  pending: {
    label: "Validação pendente",
    className: "bg-amber/15 text-foreground",
    icon: Clock3,
    message: "Ainda não confirmamos este cupom. Confira as condições na loja indicada.",
  },
  expired: {
    label: "Expirado",
    className: "bg-secondary text-muted-foreground",
    icon: CalendarX2,
    message: "A validade informada pela loja já passou. Confira a situação diretamente com a loja.",
  },
};

export const Route = createFileRoute("/cupons/$slug")({
  head: ({ params }) => {
    const title = "Detalhes do cupom | EconomizAI";
    const description =
      "Consulte benefício, condições, validade e status de verificação do cupom no EconomizAI.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `${SITE_URL}/cupons/${params.slug}` },
        { property: "og:image", content: `${SITE_URL}/og-descontai.jpg` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: `${SITE_URL}/og-descontai.jpg` },
      ],
      links: [{ rel: "canonical", href: `${SITE_URL}/cupons/${params.slug}` }],
    };
  },
  component: CouponDetailPage,
  errorComponent: () => (
    <PageShell>
      <CouponNotFound />
    </PageShell>
  ),
  notFoundComponent: () => (
    <PageShell>
      <CouponNotFound />
    </PageShell>
  ),
});

/** Moldura comum Solaris usada também pelos estados de erro. */
function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <SolPageShell>
      <Shell className="py-[clamp(2rem,5vw,4rem)]">{children}</Shell>
    </SolPageShell>
  );
}

/** Estado de slug inexistente ou cupom removido. */
function CouponNotFound() {
  return (
    <div className="sol-card mx-auto max-w-md px-6 py-14 text-center">
      <span
        aria-hidden
        className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"
      >
        <SearchX className="size-6" strokeWidth={2} />
      </span>
      <h1 className="mt-6 text-2xl font-extrabold tracking-[-0.02em] text-foreground">
        Cupom não encontrado
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Este cupom pode ter sido encerrado pela loja, alterado ou não está mais disponível.
      </p>
      <Link to="/cupons" className="sol-pill mt-8 text-sm">
        <ArrowLeft className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
        Voltar para os cupons
      </Link>
    </div>
  );
}

/** Skeleton alinhado à malha do conteúdo real. */
function CouponDetailSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando cupom"
      className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12"
    >
      <div className="sol-card flex flex-col gap-4 p-6 sm:p-8">
        <div className="h-6 w-40 rounded-full bg-secondary motion-safe:animate-pulse" />
        <div className="h-12 w-full rounded-full bg-secondary motion-safe:animate-pulse" />
        <div className="h-4 w-3/4 rounded-full bg-secondary motion-safe:animate-pulse" />
        <div className="h-24 w-full rounded-2xl bg-secondary motion-safe:animate-pulse" />
        <div className="h-32 w-full rounded-2xl bg-secondary motion-safe:animate-pulse" />
      </div>
      <div className="sol-ticket flex flex-col gap-4 p-6 sm:p-8">
        <div className="h-10 w-40 rounded-full bg-secondary motion-safe:animate-pulse" />
        <div className="h-44 w-full rounded-2xl bg-secondary motion-safe:animate-pulse" />
        <div className="h-12 w-full rounded-full bg-secondary motion-safe:animate-pulse" />
      </div>
    </div>
  );
}

function CouponDetailPage() {
  const { slug } = Route.useParams();
  const [redeemTarget, setRedeemTarget] = useState<Coupon | null>(null);
  const [redeemOpen, setRedeemOpen] = useState(false);

  const coupon = useResource(couponQueries.bySlug(slug));

  const currentId = coupon.data?.id ?? null;
  const siblings = useResource(couponQueries.byStore(currentId, 3));

  const openRedeem = useCallback((target: Coupon) => {
    setRedeemTarget(target);
    setRedeemOpen(true);
  }, []);

  if (coupon.isLoading) {
    return (
      <PageShell>
        <CouponDetailSkeleton />
      </PageShell>
    );
  }

  if (coupon.error) {
    return (
      <PageShell>
        <div role="alert" className="sol-card mx-auto max-w-md p-8 text-center">
          <p className="text-sm font-semibold text-foreground">{coupon.error}</p>
          <button
            type="button"
            onClick={coupon.refetch}
            disabled={coupon.isFetching}
            aria-busy={coupon.isFetching}
            className="sol-pill mt-6 text-sm"
          >
            {coupon.isFetching ? "Tentando novamente…" : "Tentar novamente"}
          </button>
        </div>
      </PageShell>
    );
  }

  if (!coupon.data) {
    return (
      <PageShell>
        <CouponNotFound />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <CouponDetailContent
        coupon={coupon.data}
        siblings={siblings.data ?? []}
        siblingsLoading={siblings.isLoading}
        onRedeem={openRedeem}
      />

      {!hasLiveCatalog() ? (
        <RedeemCouponModal
          coupon={redeemTarget}
          open={redeemOpen}
          onOpenChange={setRedeemOpen}
          confirmationMessage={REDEEM_CONFIRMATION_MESSAGE}
        />
      ) : null}
    </PageShell>
  );
}

interface CouponDetailContentProps {
  coupon: Coupon;
  siblings: Coupon[];
  siblingsLoading: boolean;
  onRedeem: (coupon: Coupon) => void;
}

function CouponDetailContent({
  coupon,
  siblings,
  siblingsLoading,
  onRedeem,
}: CouponDetailContentProps) {
  const status = getCouponStatus(coupon);
  const live = hasLiveCatalog();
  const statusMeta = live
    ? STATUS_META[status]
    : {
        ...STATUS_META[status],
        label: "Status ilustrativo",
        message: "Status e data deste cupom são exemplos fictícios, sem validação de uso na loja.",
      };
  const StatusIcon = statusMeta.icon;
  const isExpired = status === "expired";
  const eligibleItems = coupon.eligibleItems ?? [];

  const discountAmount =
    coupon.discountType === "percentage"
      ? `${coupon.discountValue}%`
      : coupon.discountType === "fixed"
        ? formatBRL(coupon.discountValue)
        : formatDiscountLabel(coupon);

  return (
    <>
      <Link to="/cupons" className="sol-pill-ghost text-sm">
        <ArrowLeft className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
        Voltar para os cupons
      </Link>

      <article className="mt-7 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:gap-12">
        <div className="sol-card min-w-0 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-foreground">
              <StoreIcon className="size-3.5 shrink-0 text-primary" strokeWidth={2.2} aria-hidden />
              {coupon.store}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
                statusMeta.className,
              )}
            >
              <StatusIcon className="size-3.5 shrink-0" strokeWidth={2.2} aria-hidden />
              {statusMeta.label}
            </span>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-[var(--sol-strong)]">
              {live ? "Cupom publicado" : "Cupom demonstrativo"}
            </span>
          </div>

          <h1 className="mt-4 text-[clamp(1.75rem,4vw,2.75rem)] text-balance text-foreground">
            {coupon.title}
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-pretty text-muted-foreground">
            {coupon.description}
          </p>

          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{statusMeta.message}</p>

          <section className="mt-8 border-t border-border pt-6" aria-labelledby="condicoes-de-uso">
            <h2
              id="condicoes-de-uso"
              className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground"
            >
              Condições de uso
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{coupon.terms}</p>
          </section>

          {eligibleItems.length > 0 ? (
            <section className="mt-8 border-t border-border pt-6" aria-labelledby="elegiveis">
              <h2
                id="elegiveis"
                className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground"
              >
                Produtos ou categorias elegíveis
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {eligibleItems.map((item) => (
                  <li
                    key={item}
                    className="rounded-full bg-secondary px-3.5 py-1.5 text-xs font-semibold text-foreground"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="mt-8 space-y-3">
            <p className="flex items-start gap-2.5 rounded-2xl bg-secondary px-4 py-3.5 text-xs leading-relaxed text-muted-foreground">
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0 text-primary"
                strokeWidth={2}
                aria-hidden
              />
              <span>{live ? CHANGE_NOTICE : DEMO_NOTICE}</span>
            </p>

            <p className="flex items-start gap-2.5 rounded-2xl border border-dashed border-primary/40 bg-primary/10 px-4 py-3.5 text-xs font-medium leading-relaxed text-foreground">
              <Ticket className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2} aria-hidden />
              <span>
                {live ? LIVE_NOTICE : "Cupom demonstrativo — código real ainda não disponível."}
              </span>
            </p>
          </div>
        </div>

        {/* Painel do benefício e ação */}
        <aside className="min-w-0">
          <div className="sol-ticket p-6 sm:p-8">
            <p className="text-[clamp(2rem,4vw,2.75rem)] font-extrabold leading-none tracking-[-0.04em] text-primary">
              {formatDiscountLabel(coupon)}
            </p>

            <div
              className="mt-5 flex items-center gap-2 rounded-2xl border border-dashed border-border bg-secondary px-4 py-3.5"
              aria-label={
                live
                  ? "Código não disponível no catálogo público"
                  : "Código do cupom parcialmente oculto"
              }
            >
              <Ticket className="size-4 shrink-0 text-primary" strokeWidth={2.2} aria-hidden />
              <span className="truncate font-mono text-sm font-bold tracking-[0.14em] text-foreground">
                {live ? "Código não disponível" : maskCouponCode(coupon.code)}
              </span>
              <span className="ml-auto shrink-0 text-[0.7rem] font-semibold text-muted-foreground">
                {live ? "Consulte a loja" : "Oculto"}
              </span>
            </div>

            <dl className="mt-6 space-y-2.5 border-t border-dashed border-border pt-5 text-xs">
              <Row label="Tipo de desconto" icon={Tag}>
                {DISCOUNT_TYPE_LABEL[coupon.discountType]}
              </Row>
              <Row label="Valor ou percentual">{discountAmount}</Row>
              <Row label="Compra mínima">
                {coupon.minimumPurchase === null
                  ? "Sem valor mínimo"
                  : formatBRL(coupon.minimumPurchase)}
              </Row>
              <Row label="Validade" icon={CalendarClock}>
                {formatDateBR(coupon.expiresAt)}
              </Row>
              <Row label="Última verificação" icon={Clock3}>
                {coupon.checkedAt ? formatDateBR(coupon.checkedAt) : "Ainda não verificado"}
              </Row>
              <Row label="Status" icon={BadgeCheck}>
                {statusMeta.label}
              </Row>
              {!live ? (
                <Row label="Custo demonstrativo do resgate" icon={Coins}>
                  {formatCreditsLabel(COUPON_REDEMPTION_COST)}
                </Row>
              ) : null}
            </dl>

            {isExpired ? (
              <button
                type="button"
                disabled
                aria-label={`${live ? "Cupom expirado" : "Exemplo expirado"}: ${coupon.title} da loja ${coupon.store}`}
                className="sol-pill-ghost mt-6 w-full cursor-not-allowed bg-secondary text-sm text-muted-foreground hover:border-border hover:text-muted-foreground"
              >
                {live ? "Cupom expirado" : "Exemplo expirado"}
              </button>
            ) : live && coupon.destinationUrl ? (
              <a
                href={coupon.destinationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sol-pill mt-6 w-full text-sm"
              >
                <Ticket className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
                Consultar na loja
              </a>
            ) : live ? (
              <button
                type="button"
                disabled
                className="sol-pill-ghost mt-6 w-full cursor-not-allowed bg-secondary text-sm text-muted-foreground"
              >
                Link da loja indisponível
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onRedeem(coupon)}
                aria-label={`Simular resgate do cupom ${coupon.title} da loja ${coupon.store} por ${COUPON_REDEMPTION_COST} créditos demonstrativos`}
                className="sol-pill mt-6 w-full text-sm"
              >
                <Ticket className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
                Simular resgate
              </button>
            )}

            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              {live
                ? "O catálogo mostra as condições conferidas, mas não libera códigos nem realiza resgates."
                : "Nenhum crédito é debitado nesta simulação e o código completo permanece oculto."}
            </p>
          </div>
        </aside>
      </article>

      {/* Outros cupons da mesma loja */}
      {siblingsLoading || siblings.length > 0 ? (
        <section className="mt-16 border-t border-border pt-12" aria-labelledby="mesma-loja">
          <SolHeading
            eyebrow={coupon.store}
            title={<span id="mesma-loja">Outros cupons de {coupon.store}</span>}
            description={
              live
                ? "Consulte a validade e as condições de cada benefício diretamente na loja."
                : `Cupons demonstrativos, com custo ilustrativo de ${COUPON_REDEMPTION_COST} créditos por resgate.`
            }
          />
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {siblingsLoading
              ? Array.from({ length: 3 }).map((_, index) => (
                  <SolCouponCardSkeleton key={`sibling-skeleton-${index}`} />
                ))
              : siblings.map((item) => (
                  <SolCouponCard key={item.id} coupon={item} onRedeem={onRedeem} />
                ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

/** Linha rótulo + valor da lista de definição do painel. */
function Row({
  label,
  children,
  icon: Icon,
}: {
  label: string;
  children: React.ReactNode;
  icon?: typeof Tag;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
        {Icon ? (
          <Icon className="size-3.5 shrink-0 text-primary" strokeWidth={2} aria-hidden />
        ) : null}
        {label}
      </dt>
      <dd className="text-right font-semibold text-foreground">{children}</dd>
    </div>
  );
}
