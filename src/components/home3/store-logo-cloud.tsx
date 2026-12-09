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
 * Os SVGs têm o viewBox recortado no desenho, sem margem interna.
 * `scale` iguala a área visual: altura proporcional a √(4 ÷ largura/altura).
 * Depois, ajuste óptico: Shopee (vertical) sobe; SHEIN (letras grossas)
 * e Casas Bahia (bloco sólido) descem.
 */
const STORES = [
  { name: "Mercado Livre", src: mercadoLivre, scale: 1.12 },
  { name: "Shopee", src: shopee, scale: 1.9 },
  { name: "Amazon", src: amazon, scale: 1.02 },
  { name: "Magalu", src: magalu, scale: 0.77 },
  { name: "TikTok Shop", src: tiktokShop, scale: 0.85 },
  { name: "SHEIN", src: shein, scale: 0.76 },
  { name: "Casas Bahia", src: casasBahia, scale: 0.84 },
  { name: "Americanas", src: americanas, scale: 0.88 },
] as const;

/**
 * Faixa de logos em uma linha, rolando sem fim, em preto a 40%. Duas cópias
 * idênticas e `translateX(-50%)` fecham o laço sem emenda; cada item tem o
 * mesmo respiro dos dois lados, então o espaço entre logos é sempre igual.
 */
export function StoreLogoCloud({ className }: { className?: string }) {
  return (
    <section
      aria-label="Lojas"
      className={cn(
        "group/logos relative -mx-3 overflow-hidden py-[clamp(1rem,3svh,2.25rem)] [--logo-h:clamp(18px,1.6vw,34px)] lg:mx-0",
        className,
      )}
    >
      {/* Cor vira preto sólido; branco interno (o "S" da Shopee, as letras da
          Casas Bahia) fica vazado em vez de virar bloco preto. */}
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter id="store-logo-mono" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -0.2126 -0.7152 -0.0722 0 1"
          />
          <feComponentTransfer>
            <feFuncA type="discrete" tableValues="0 1 1 1 1 1 1 1 1 1" />
          </feComponentTransfer>
          <feComposite in2="SourceAlpha" operator="in" />
        </filter>
      </svg>
      <div
        className="tl-marquee flex group-hover/logos:[animation-play-state:paused]"
        style={{ "--marquee-duration": "40s" } as React.CSSProperties}
      >
        {[0, 1].map((copy) => (
          <ul
            key={copy}
            aria-hidden={copy === 1 || undefined}
            className="m-0 flex shrink-0 list-none items-center p-0"
          >
            {STORES.map((store) => (
              <li
                key={store.name}
                className="flex h-[calc(var(--logo-h)*1.9)] shrink-0 items-center px-[clamp(1.5rem,3vw,4rem)]"
              >
                <img
                  src={store.src}
                  alt={copy === 0 ? store.name : ""}
                  loading="lazy"
                  decoding="async"
                  style={{ "--logo-scale": store.scale } as React.CSSProperties}
                  className="block h-[calc(var(--logo-h)*var(--logo-scale))] w-auto max-w-none opacity-40 [filter:url(#store-logo-mono)]"
                />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}
