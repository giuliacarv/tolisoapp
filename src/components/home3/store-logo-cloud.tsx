import { Plus } from "lucide-react";

import amazon from "@/assets/brand/stores/amazon.svg";
import americanas from "@/assets/brand/stores/americanas.svg";
import casasBahia from "@/assets/brand/stores/casas-bahia.svg";
import magalu from "@/assets/brand/stores/magalu.svg";
import mercadoLivre from "@/assets/brand/stores/mercado-livre.svg";
import shein from "@/assets/brand/stores/shein.svg";
import shopee from "@/assets/brand/stores/shopee.svg";
import tiktokShop from "@/assets/brand/stores/tiktok-shop.svg";
import { cn } from "@/lib/utils";

/**
 * Logos oficiais das lojas. `size` compensa proporções muito diferentes
 * (o da Shopee é vertical; o da SHEIN, só letras finas).
 */
const STORES = [
  { name: "Mercado Livre", src: mercadoLivre, size: "h-[46%] max-w-[64%]" },
  { name: "Shopee", src: shopee, size: "h-[50%] max-w-[40%]" },
  { name: "Amazon", src: amazon, size: "h-[38%] max-w-[58%]" },
  { name: "Magalu", src: magalu, size: "h-[22%] max-w-[66%]" },
  { name: "TikTok Shop", src: tiktokShop, size: "h-[24%] max-w-[66%]" },
  { name: "SHEIN", src: shein, size: "h-[20%] max-w-[56%]" },
  { name: "Casas Bahia", src: casasBahia, size: "h-[34%] max-w-[62%]" },
  { name: "Americanas", src: americanas, size: "h-[26%] max-w-[64%]" },
] as const;

/**
 * Faixa de logos em uma linha, rolando sem fim. Duas cópias idênticas da
 * lista e `translateX(-50%)` fecham o laço sem emenda; a segunda cópia é
 * decorativa. Com movimento reduzido, a faixa fica parada.
 */
export function StoreLogoCloud({ className }: { className?: string }) {
  return (
    <section
      aria-label="Lojas"
      className={cn(
        "group/logos -mx-3 overflow-x-clip border-y border-[var(--ink)] bg-[var(--surface)] lg:mx-0",
        className,
      )}
    >
      <div
        className="tl-marquee flex group-hover/logos:[animation-play-state:paused]"
        style={{ "--marquee-duration": "36s" } as React.CSSProperties}
      >
        {[0, 1].map((copy) => (
          <ul
            key={copy}
            aria-hidden={copy === 1 || undefined}
            className="m-0 flex shrink-0 list-none p-0"
          >
            {STORES.map((store, index) => (
              <li
                key={store.name}
                className={cn(
                  "relative grid h-[clamp(4.5rem,10svh,7.5rem)] w-[clamp(9.5rem,12.5vw,17rem)] shrink-0 place-items-center border-r border-[var(--ink)]",
                  index % 2 === 1 && "bg-[var(--tint)]",
                )}
              >
                <img
                  src={store.src}
                  alt={copy === 0 ? store.name : ""}
                  loading="lazy"
                  decoding="async"
                  className={cn("w-auto object-contain", store.size)}
                />
                {index % 2 === 0 ? (
                  <>
                    <Plus
                      aria-hidden
                      strokeWidth={2.5}
                      className="absolute -right-[9px] -top-[10px] z-10 size-[18px] text-[var(--ink)]"
                    />
                    <Plus
                      aria-hidden
                      strokeWidth={2.5}
                      className="absolute -bottom-[10px] -right-[9px] z-10 size-[18px] text-[var(--ink)]"
                    />
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}
