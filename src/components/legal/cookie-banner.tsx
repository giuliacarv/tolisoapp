import { useEffect, useState } from "react";

import { Link } from "@tanstack/react-router";
import { Cookie } from "lucide-react";

import { Switch } from "@/components/ui/switch";
import { useCookieConsent } from "@/hooks/use-cookie-consent";
import { COOKIE_CATEGORIES, defaultConsent, type CookieConsent } from "@/lib/cookie-consent";
import { cn } from "@/lib/utils";

/**
 * BANNER DE COOKIES (PROVISÓRIO)
 * ---------------------------------------------------------------------------
 * Controla apenas a preferência local do visitante. Nenhum script de análise,
 * publicidade ou rede de afiliados é carregado aqui — categorias não
 * essenciais permanecem desativadas até existir consentimento explícito.
 */
export function CookieBanner({ inline = false }: { readonly inline?: boolean }) {
  const { needsDecision, acceptEssential, acceptAll, save } = useCookieConsent();
  const [customizing, setCustomizing] = useState(false);
  const [draft, setDraft] = useState<CookieConsent>(() => defaultConsent());

  useEffect(() => {
    if (!needsDecision) setCustomizing(false);
  }, [needsDecision]);

  if (!needsDecision) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-banner-titulo"
      className={cn(
        "theme-solaris",
        inline
          ? "relative bg-background"
          : "fixed inset-x-0 bottom-[calc(var(--site-mobile-nav-height)_+_env(safe-area-inset-bottom))] z-50 md:bottom-0",
        "p-[var(--gutter)] sm:p-4",
      )}
    >
      <div className="sol-card mx-auto w-full max-w-7xl border border-border p-3 shadow-float sm:p-4 xl:flex xl:items-center xl:gap-6 xl:p-3">
        <div className="xl:min-w-0 xl:flex-1">
          <div className="xl:flex xl:items-center xl:gap-3">
            <div className="flex items-start gap-3 xl:shrink-0">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Cookie className="size-5" strokeWidth={2.2} aria-hidden />
              </span>
              <h2
                id="cookie-banner-titulo"
                className="pt-2 text-base font-extrabold text-foreground xl:pt-0"
              >
                Este site usa cookies
              </h2>
            </div>
            <p className="mt-2 text-fluid-xs leading-[1.45] text-muted-foreground xl:mt-0 xl:min-w-0 xl:flex-1">
              Usamos cookies essenciais para o funcionamento da interface. Categorias de
              preferências, análise e publicidade/afiliados ficam desativadas até você autorizar.
              Nenhum rastreador é carregado nesta versão.{" "}
              <Link
                to="/cookies"
                className="inline-flex min-h-8 items-center font-semibold text-primary underline-offset-4 hover:underline"
              >
                Política de cookies.
              </Link>
            </p>
          </div>
        </div>

        {customizing ? (
          <ul className="mt-5 space-y-3 border-t border-border pt-5">
            {COOKIE_CATEGORIES.map((category) => (
              <li key={category.id} className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-fluid-xs font-semibold text-foreground">
                    {category.title}
                    {category.locked ? (
                      <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                        sempre ativo
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-1 text-fluid-micro leading-[1.7] text-muted-foreground">
                    {category.description}
                  </p>
                </div>
                <Switch
                  checked={category.locked ? true : Boolean(draft[category.id])}
                  disabled={category.locked}
                  aria-label={`Cookies de ${category.title.toLowerCase()}`}
                  onCheckedChange={(checked) =>
                    setDraft((current) => ({ ...current, [category.id]: checked }))
                  }
                />
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-3 grid grid-cols-2 gap-2 min-[380px]:grid-cols-3 sm:mt-5 sm:flex sm:justify-end xl:mt-0 xl:shrink-0 xl:flex-nowrap">
          <button
            type="button"
            onClick={acceptEssential}
            className="sol-pill-ghost min-h-10 w-full px-1 text-[0.68rem] sm:min-h-12 sm:w-auto sm:px-5 sm:text-sm"
          >
            Aceitar necessários
          </button>

          {customizing ? (
            <button
              type="button"
              onClick={() =>
                save({ ...draft, essential: true, decidedAt: new Date().toISOString() })
              }
              className="sol-pill-ghost min-h-10 w-full px-1 text-[0.68rem] sm:min-h-12 sm:w-auto sm:px-5 sm:text-sm"
            >
              Salvar preferências
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCustomizing(true)}
              className="sol-pill-ghost min-h-10 w-full px-1 text-[0.68rem] sm:min-h-12 sm:w-auto sm:px-5 sm:text-sm"
              aria-expanded={customizing}
            >
              Personalizar
            </button>
          )}

          <button
            type="button"
            onClick={acceptAll}
            className="sol-pill col-span-2 min-h-10 w-full px-1 text-[0.68rem] sm:col-span-1 sm:min-h-12 sm:w-auto sm:px-5 sm:text-sm min-[380px]:col-span-1"
          >
            Aceitar todos
          </button>
        </div>
      </div>
    </div>
  );
}
