import { Link } from "@tanstack/react-router";
import { ArrowLeft, SearchX } from "lucide-react";

import { cn } from "@/lib/utils";

/** Placeholder neutro reutilizado nas linhas do skeleton. */
function Bar({ className }: { className?: string }) {
  return <div className={cn("rounded-full bg-secondary motion-safe:animate-pulse", className)} />;
}

/** Skeleton completo da página de oferta (mesma malha do conteúdo real). */
export function ProductDetailSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando oferta"
      className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12"
    >
      <div className="flex flex-col gap-4">
        <div className="sol-card p-3">
          <div className="aspect-[4/3] w-full rounded-[1.5rem] bg-secondary motion-safe:animate-pulse" />
        </div>
        <div className="flex gap-3">
          <Bar className="size-16 rounded-2xl sm:size-20" />
          <Bar className="size-16 rounded-2xl sm:size-20" />
        </div>
      </div>

      <div className="sol-card flex flex-col gap-4 p-5 sm:p-8">
        <Bar className="h-6 w-40" />
        <Bar className="h-10 w-full" />
        <Bar className="h-10 w-3/4" />
        <Bar className="h-4 w-2/3" />
        <Bar className="h-28 w-full rounded-[1.5rem]" />
        <Bar className="h-12 w-full sm:w-64" />
        <Bar className="h-4 w-full" />
        <Bar className="h-4 w-5/6" />
        <Bar className="h-24 w-full rounded-2xl" />
      </div>
    </div>
  );
}

/** Estado de slug inexistente ou oferta removida. */
export function ProductNotFound() {
  return (
    <div className="sol-card mx-auto max-w-md px-6 py-14 text-center">
      <span
        aria-hidden
        className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"
      >
        <SearchX className="size-6" strokeWidth={2} />
      </span>
      <h1 className="mt-6 text-2xl font-extrabold tracking-[-0.02em] text-foreground">
        Oferta não encontrada
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Esta oferta pode ter sido removida, alterada ou não está mais disponível.
      </p>
      <Link to="/ofertas" className="sol-pill mt-8 text-sm">
        <ArrowLeft className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
        Voltar para as ofertas
      </Link>
    </div>
  );
}
