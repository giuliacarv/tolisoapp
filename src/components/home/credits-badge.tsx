import { Coins } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

interface CreditsBadgeProps {
  readonly className?: string;
}

/** Link para a explicação demonstrativa de créditos, sem sugerir um saldo ativo. */
export function CreditsBadge({ className }: CreditsBadgeProps) {
  return (
    <Link
      to="/creditos"
      aria-label="Entender os créditos demonstrativos"
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gold/45 bg-gold/10 px-3 py-1.5 text-xs font-semibold tracking-tight text-foreground transition-colors hover:border-gold/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <Coins className="h-3.5 w-3.5 text-gold" strokeWidth={2} aria-hidden />
      <span>Créditos</span>
      <span className="text-[0.65rem] font-extrabold uppercase tracking-wide">demo</span>
    </Link>
  );
}
