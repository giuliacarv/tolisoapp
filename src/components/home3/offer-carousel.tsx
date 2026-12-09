import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState, type TransitionEvent } from "react";

import { OfferCard } from "@/components/brand/offer-card";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

const AUTOPLAY_MS = 3200;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return reduced;
}

/**
 * Carrossel widescreen infinito: avança um card por vez, pausa no hover/foco e com
 * movimento reduzido. Renderiza três cópias da lista; só a do meio é acessível, e ao
 * sair dela o índice volta sem animação para a posição equivalente.
 */
export function OfferCarousel({
  products,
  onDetails,
}: {
  products: Product[];
  onDetails: (product: Product, trigger?: HTMLElement) => void;
}) {
  const count = products.length;
  const [index, setIndex] = useState(count);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const reduced = usePrefersReducedMotion();
  const looping = count > 1;

  useEffect(() => setIndex(count), [count]);

  useEffect(() => {
    if (!looping || paused || reduced) return;
    const timer = window.setInterval(() => setIndex((current) => current + 1), AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [looping, paused, reduced]);

  useEffect(() => {
    if (animate) return;
    // Dois quadros: o salto sem transição é pintado antes de religar a animação.
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setAnimate(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [animate]);

  function settle(event: TransitionEvent<HTMLUListElement>) {
    if (event.target !== event.currentTarget) return;
    if (index >= count && index < count * 2) return;
    setAnimate(false);
    setIndex(((((index - count) % count) + count) % count) + count);
  }

  const copies = looping ? [0, 1, 2] : [1];

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="overflow-hidden py-1">
        <ul
          aria-label="Achados em destaque"
          onTransitionEnd={settle}
          className={cn(
            "m-0 flex list-none gap-[var(--carousel-gap)] p-0 pl-[5%]",
            animate && "transition-transform duration-700 ease-[cubic-bezier(.22,.8,.25,1)]",
          )}
          style={{
            transform: looping
              ? `translateX(calc(${-index} * (var(--carousel-slide) + var(--carousel-gap))))`
              : undefined,
          }}
        >
          {copies.flatMap((copy) =>
            products.map((product) => {
              const hidden = copy !== 1;
              return (
                <li
                  key={`${copy}-${product.id}`}
                  aria-hidden={hidden || undefined}
                  inert={hidden || undefined}
                  className="w-[var(--carousel-slide)] shrink-0"
                >
                  <OfferCard product={product} onDetails={onDetails} />
                </li>
              );
            }),
          )}
        </ul>
      </div>
      {looping ? (
        <>
          <button
            type="button"
            className="icon-btn absolute left-[1.5%] top-[38%] z-10 !size-12 !bg-[var(--surface)] !text-[var(--ink)] shadow-[var(--shadow-sticker)]"
            aria-label="Achado anterior"
            onClick={() => setIndex((current) => current - 1)}
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            className="icon-btn absolute right-[1.5%] top-[38%] z-10 !size-12 !bg-[var(--ink)] !text-[var(--surface)] shadow-[var(--shadow-sticker)]"
            aria-label="Próximo achado"
            onClick={() => setIndex((current) => current + 1)}
          >
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </>
      ) : null}
    </div>
  );
}
