import { Droplet, House, Laptop, Shirt, Smartphone, Watch } from "lucide-react";

import type { Category, CategoryIconName } from "@/types";

import { brand } from "./assets";

const ICONS: Record<CategoryIconName, typeof House> = {
  smartphone: Smartphone,
  home: House,
  sparkles: Droplet,
  shirt: Shirt,
  laptop: Laptop,
  watch: Watch,
};

export function CategoryIcon({ name }: { name: Category["iconName"] }) {
  const Icon = ICONS[name] ?? House;
  return <Icon className="size-5" aria-hidden />;
}

/** Campo de cor e glifo de cada categoria (confete do brandbook). */
const ART: Record<CategoryIconName, { tone: string; glyph: string }> = {
  smartphone: { tone: "bg-[var(--sky)] text-[var(--on-sky)]", glyph: brand.prodFone },
  home: { tone: "bg-[var(--candy)] text-[var(--on-candy)]", glyph: brand.prodAirfryer },
  sparkles: { tone: "bg-[var(--grape)] text-[var(--on-grape)]", glyph: brand.prodSerum },
  shirt: { tone: "bg-[var(--brand)] text-[var(--on-brand)]", glyph: brand.prodTenis },
  laptop: { tone: "bg-[var(--ink)] text-[var(--surface)]", glyph: brand.prodTeclado },
  watch: { tone: "bg-[var(--tint)] text-[var(--ink)]", glyph: brand.lisoSacou },
};

export const categoryArt = (name: Category["iconName"]) => ART[name] ?? ART.home;
