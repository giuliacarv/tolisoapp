import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useState } from "react";

import { CategoryIcon } from "@/components/brand/category-visual";
import { Cost } from "@/components/brand/parts";
import { useRedeem } from "@/components/brand/redeem-context";
import { productPriceLabel } from "@/domain/products/price-label";
import { getProductUnavailableReason } from "@/domain/products/product-rules";
import { useResource } from "@/hooks/use-async-resource";
import { getProductRetailerLink } from "@/lib/catalog-links";
import { formatBRL } from "@/lib/format";
import { categoryQueries, productQueries } from "@/services";

/** Mega menu: categorias mestres, achados da categoria e destaque. */
export function MegaMenu({ onSelect }: { onSelect: () => void }) {
  const categories = useResource(categoryQueries.list());
  const products = useResource(productQueries.list());
  const { redeemProduct } = useRedeem();
  const [activeId, setActiveId] = useState<string | null>(null);

  if (categories.status === "loading") {
    return (
      <div className="mega !block p-6">
        <p role="status" className="m-0 text-sm text-[var(--ink-soft)]">
          Carregando categorias...
        </p>
      </div>
    );
  }
  if (categories.status === "error") {
    return (
      <div role="alert" className="mega !block p-6">
        <p className="m-0 text-sm">Não conseguimos carregar as categorias agora.</p>
        <button
          type="button"
          onClick={categories.refetch}
          className="tl-btn tl-btn--ghost tl-btn--sm mt-3 min-h-11"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  const list = categories.data ?? [];
  const active = list.find((category) => category.id === activeId) ?? list[0];
  const activeLabel = active?.label.trim().toLowerCase() ?? "";
  const inCategory = (products.data ?? []).filter(
    (product) =>
      active &&
      (product.categoryId === active.id || product.category.trim().toLowerCase() === activeLabel),
  );
  const highlight =
    inCategory.find((product) => !getProductUnavailableReason(product)) ?? inCategory[0];
  const canRedeem =
    highlight &&
    !getProductUnavailableReason(highlight) &&
    Boolean(getProductRetailerLink(highlight));

  return (
    <div className="mega">
      <ul className="mega__masters m-0 list-none">
        {list.map((category) => (
          <li key={category.id}>
            <Link
              to="/categorias/$slug"
              params={{ slug: category.slug }}
              onClick={onSelect}
              onMouseEnter={() => setActiveId(category.id)}
              onFocus={() => setActiveId(category.id)}
              aria-current={category.id === active?.id ? "true" : undefined}
            >
              <span className="ri">
                <CategoryIcon name={category.iconName} />
              </span>
              <span className="flex-1">{category.label}</span>
              <ChevronRight className="size-4 opacity-60" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>

      <div className="mega__subs !grid-cols-1">
        {active ? (
          <div>
            <h3>{active.label}</h3>
            <ul>
              <li className="pb-2 text-[15px] text-[var(--ink-soft)]">{active.description}</li>
              {inCategory.slice(0, 6).map((product) => (
                <li key={product.id}>
                  <Link to="/ofertas/$slug" params={{ slug: product.slug }} onClick={onSelect}>
                    {product.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/categorias/$slug"
                  params={{ slug: active.slug }}
                  onClick={onSelect}
                  className="!font-bold !text-[var(--ink)]"
                >
                  Ver todos os achados
                </Link>
              </li>
            </ul>
          </div>
        ) : null}
      </div>

      <div className="mega__promo">
        {highlight ? (
          <>
            <span className="self-start rounded-full bg-[var(--surface)] px-2.5 py-1 text-xs font-bold text-[var(--ink)]">
              Achado da categoria
            </span>
            {highlight.image ? (
              <img src={highlight.image} alt="" className="mx-auto h-36 w-full object-contain" />
            ) : null}
            <strong className="text-lg leading-snug">{highlight.name}</strong>
            <span className="flex items-baseline gap-2">
              <span className="disp text-[32px]">{productPriceLabel(highlight)}</span>
              {highlight.originalPrice > highlight.currentPrice ? (
                <span className="of2__old">{formatBRL(highlight.originalPrice)}</span>
              ) : null}
            </span>
            {canRedeem ? (
              <button type="button" className="btn-res" onClick={() => redeemProduct(highlight)}>
                Resgatar <Cost value={highlight.creditsRequired} />
              </button>
            ) : (
              <Link
                to="/ofertas/$slug"
                params={{ slug: highlight.slug }}
                onClick={onSelect}
                className="btn-res"
              >
                Ver detalhes
              </Link>
            )}
          </>
        ) : (
          <strong className="text-lg">Garimpe por categoria</strong>
        )}
      </div>
    </div>
  );
}
