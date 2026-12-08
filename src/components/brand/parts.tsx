import { cn } from "@/lib/utils";

/** Moeda do Liso: só preenchimento, nunca recebe texto. */
export function Coin({ className }: { className?: string }) {
  return <span className={cn("coin", className)} aria-hidden="true" />;
}

/** Custo em créditos dentro do botão de resgate. */
export function Cost({ value }: { value: number }) {
  return (
    <span className="cost">
      <Coin /> {value}
      <span className="sr-only"> {value === 1 ? "crédito" : "créditos"}</span>
    </span>
  );
}

const slugify = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/** Selo com o nome da loja; recebe a logo oficial quando houver kit de marca. */
export function StoreLogo({ store, className }: { store: string; className?: string }) {
  return (
    <span className={cn("slogo", className)} data-logo-slot={slugify(store)}>
      {store}
    </span>
  );
}
