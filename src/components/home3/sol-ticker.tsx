import { useResource } from "@/hooks/use-async-resource";
import { storeQueries } from "@/services";
import { hasLiveCatalog } from "@/services/live-catalog-source";

/**
 * Faixa laranja com marquee de lojas cadastradas ou exemplos demonstrativos.
 * A legenda deixa explícita a origem da lista para não sugerir parcerias.
 */
export function SolTicker() {
  const stores = useResource(storeQueries.list({ activeOnly: true }));
  const live = hasLiveCatalog();
  const items = stores.data ?? [];

  if (items.length === 0) return null;

  const loop = [...items, ...items];

  return (
    <section
      aria-label={live ? "Lojas cadastradas no catálogo" : "Exemplos de lojas"}
      className="sol-band overflow-hidden py-5"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-3 px-4 sm:flex-row sm:gap-6">
        <p className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-white">
          {live ? "Lojas cadastradas" : "Exemplos de lojas"}
        </p>
        <div className="group flex w-full overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          <ul
            className="marquee-track flex shrink-0 items-center gap-12 pr-12 group-hover:[animation-play-state:paused]"
            style={{ animationDuration: `${loop.length * 3}s` }}
          >
            {loop.map((store, index) => (
              <li
                key={`${store.id}-${index}`}
                aria-hidden={index >= items.length}
                className="flex shrink-0 items-center gap-3"
              >
                {/* Marca-texto: o SVG monocromático não sobrevive à inversão. */}
                <span className="h-1.5 w-1.5 rounded-full bg-white/50" aria-hidden />
                <span className="text-base font-extrabold uppercase tracking-[0.18em] text-white">
                  {store.name}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
