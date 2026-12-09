import { CouponCard } from "@/components/brand/coupon-card";
import { Cost } from "@/components/brand/parts";
import { useRedeem } from "@/components/brand/redeem-context";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  CalendarX2,
  Clock3,
  SearchX,
  Store as StoreIcon,
  Tag,
  Ticket,
} from "lucide-react";

import { Shell, SolHeading, SolPageShell } from "@/components/home3/shell";
import { formatDiscountLabel, getCouponStatus } from "@/domain/coupons/coupon-rules";
import { useResource } from "@/hooks/use-async-resource";
import { formatBRL, formatDateBR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { couponQueries } from "@/services";
import type { Coupon, CouponStatus } from "@/types";

import { SITE_NAME } from "@/config/site";
import { evaluateCouponSeoPolicy, sanitizeCouponForPublicSsr } from "@/domain/seo";
import { applySsrRobotsHeader, markSsrBackendUnavailable } from "@/lib/seo-http";
import {
  buildCouponDetailStructuredData,
  buildPageHead,
  formatPageTitle,
  truncateSeoText,
} from "@/lib/seo";

const CHANGE_NOTICE =
  "Cupons podem ser alterados ou encerrados pelas lojas sem aviso prévio. Consulte as condições antes de concluir sua compra.";
const CODE_NOTICE = "O código aparece quando você resgata o cupom.";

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
    label: "Conferido",
    className: "bg-saving/10 text-saving",
    icon: BadgeCheck,
    message: "Cupom conferido pela curadoria na data da última verificação.",
  },
  pending: {
    label: "Aguardando verificação",
    className: "bg-amber/15 text-foreground",
    icon: Clock3,
    message: "Ainda não confirmamos este cupom. Confira as condições na loja indicada.",
  },
  expired: {
    label: "Expirado",
    className: "bg-secondary text-muted-foreground",
    icon: CalendarX2,
    message: "Esse cupom perdeu a validade. Confira outras oportunidades.",
  },
};

export const Route = createFileRoute("/cupons/$slug")({
  loader: async ({ context, params }) => {
    let initialCoupon: Coupon | null = null;
    try {
      initialCoupon = await context.queryClient.ensureQueryData(couponQueries.bySlug(params.slug));
    } catch {
      markSsrBackendUnavailable();
      return { initialCoupon: null as Coupon | null, loadError: true };
    }
    if (!initialCoupon) {
      throw notFound();
    }
    const seoDecision = evaluateCouponSeoPolicy(initialCoupon);
    if (!seoDecision.indexable) {
      applySsrRobotsHeader(
        seoDecision.robots === "noindex, nofollow" ? "noindex, nofollow" : "noindex, follow",
      );
    }
    // T04: nunca serializar o código do cupom no HTML/hydration SSR anônimo.
    return { initialCoupon: sanitizeCouponForPublicSsr(initialCoupon), loadError: false };
  },
  head: ({ params, loaderData }) => {
    const coupon = loaderData?.initialCoupon ?? null;
    const loadError = loaderData?.loadError ?? false;

    if (!coupon && !loadError) {
      return buildPageHead({
        title: `Cupom não encontrado | ${SITE_NAME}`,
        description: `Este cupom não está disponível ou o endereço não foi encontrado na ${SITE_NAME}. Explore outros cupons e promoções online.`,
        path: `/cupons/${params.slug}`,
        noindex: true,
      });
    }

    if (coupon) {
      const seoDecision = evaluateCouponSeoPolicy(coupon);
      const title = formatPageTitle(`Cupom ${coupon.store}: ${coupon.title}`, 60);
      const description = truncateSeoText(
        `Cupom ${coupon.store} na ${SITE_NAME}: ${coupon.description || "confira benefício, regras, validade e condições de uso antes de comprar."}`,
        158,
      );
      return buildPageHead({
        title,
        description,
        path: `/cupons/${params.slug}`,
        ogType: "website",
        noindex: !seoDecision.indexable,
      });
    }

    return buildPageHead({
      title: `Detalhes do cupom | ${SITE_NAME}`,
      description: `Consulte benefício, condições, validade e status de verificação do cupom na ${SITE_NAME}.`,
      path: `/cupons/${params.slug}`,
      ogType: "website",
      noindex: true,
    });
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
        Não encontramos esse cupom.
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Confira outros cupons publicados no PescaOferta.
      </p>
      <Link to="/cupons" className="sol-pill mt-8 text-sm">
        <ArrowLeft className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
        Voltar aos cupons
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
  const { initialCoupon, loadError } = Route.useLoaderData();
  const coupon = useResource({
    ...couponQueries.bySlug(slug),
    ...(loadError ? {} : { initialData: initialCoupon, initialDataUpdatedAt: 0 }),
  });

  const currentId = coupon.data?.id ?? null;
  const siblings = useResource(couponQueries.byStore(currentId, 3));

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
          <p className="text-sm font-semibold text-foreground">
            Não conseguimos carregar este cupom agora.
          </p>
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
      />
    </PageShell>
  );
}

interface CouponDetailContentProps {
  coupon: Coupon;
  siblings: Coupon[];
  siblingsLoading: boolean;
}

function CouponDetailContent({ coupon, siblings, siblingsLoading }: CouponDetailContentProps) {
  const status = getCouponStatus(coupon);
  const statusMeta = STATUS_META[status];
  const StatusIcon = statusMeta.icon;
  const isExpired = status === "expired";
  const eligibleItems = coupon.eligibleItems ?? [];
  const { redeemCoupon } = useRedeem();

  const discountAmount =
    coupon.discountType === "percentage"
      ? `${coupon.discountValue}%`
      : coupon.discountType === "fixed"
        ? formatBRL(coupon.discountValue)
        : formatDiscountLabel(coupon);

  const structuredData = buildCouponDetailStructuredData(coupon);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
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
              <span>{CHANGE_NOTICE}</span>
            </p>

            <p className="flex items-start gap-2.5 rounded-2xl border border-dashed border-primary/40 bg-primary/10 px-4 py-3.5 text-xs font-medium leading-relaxed text-foreground">
              <Ticket className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2} aria-hidden />
              <span>{CODE_NOTICE}</span>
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
              aria-label="Código oculto até o resgate"
            >
              <Ticket className="size-4 shrink-0 text-primary" strokeWidth={2.2} aria-hidden />
              <span className="truncate font-mono text-sm font-bold tracking-[0.14em] text-foreground">
                Código oculto
              </span>
              <span className="ml-auto shrink-0 text-[0.7rem] font-semibold text-muted-foreground">
                Resgate para ver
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
                {coupon.checkedAt ? formatDateBR(coupon.checkedAt) : "Aguardando verificação"}
              </Row>
              <Row label="Status" icon={BadgeCheck}>
                {statusMeta.label}
              </Row>
            </dl>

            {isExpired ? (
              <button
                type="button"
                disabled
                aria-label={`Cupom expirado: ${coupon.title} da loja ${coupon.store}`}
                className="sol-pill-ghost mt-6 w-full cursor-not-allowed bg-secondary text-sm text-muted-foreground hover:border-border hover:text-muted-foreground"
              >
                Cupom expirado
              </button>
            ) : (
              <button
                type="button"
                className="sol-pill mt-6 w-full gap-2 text-sm"
                onClick={() => redeemCoupon(coupon)}
              >
                Resgatar cupom <Cost value={coupon.creditsRequired} />
              </button>
            )}

            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Confira as regras, a validade e o valor mínimo antes de finalizar a compra.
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
            description="Confira a validade e as condições de cada cupom diretamente na loja."
          />
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {siblingsLoading
              ? Array.from({ length: 3 }).map((_, index) => (
                  <div
                    key={`sibling-skeleton-${index}`}
                    aria-hidden
                    className="h-[280px] animate-pulse rounded-3xl bg-[var(--tint)]"
                  />
                ))
              : siblings.map((item) => <CouponCard key={item.id} coupon={item} />)}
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
