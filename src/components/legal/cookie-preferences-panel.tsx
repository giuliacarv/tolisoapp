import { useEffect, useState } from "react";

import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import { useCookieConsent } from "@/hooks/use-cookie-consent";
import { COOKIE_CATEGORIES, defaultConsent, type CookieConsent } from "@/lib/cookie-consent";

/**
 * Painel de gestão de cookies exibido na Política de cookies.
 * Escreve apenas a preferência local: não carrega nenhum rastreador.
 */
export function CookiePreferencesPanel() {
  const { consent, hydrated, save, acceptAll, acceptEssential } = useCookieConsent();
  const [draft, setDraft] = useState<CookieConsent>(() => defaultConsent());

  useEffect(() => {
    if (consent) setDraft(consent);
  }, [consent]);

  return (
    <div className="rounded-[1.5rem] border border-border bg-secondary p-6">
      <h3 className="text-base font-extrabold text-foreground">Suas preferências de cookies</h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        {hydrated && consent
          ? "Decisão registrada neste dispositivo. Você pode alterá-la quando quiser."
          : "Nenhuma decisão registrada ainda neste dispositivo — somente cookies essenciais estão em uso."}
      </p>

      <ul className="mt-6 space-y-4 border-t border-border pt-6">
        {COOKIE_CATEGORIES.map((category) => (
          <li key={category.id} className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground">
                {category.title}
                {category.locked ? (
                  <span className="ml-2 rounded-full bg-card px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                    sempre ativo
                  </span>
                ) : null}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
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

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          className="sol-pill-ghost w-full text-sm sm:w-auto"
          onClick={() => {
            acceptEssential();
            toast("Apenas cookies essenciais permanecem ativos neste dispositivo.");
          }}
        >
          Aceitar necessários
        </button>
        <button
          type="button"
          className="sol-pill-ghost w-full text-sm sm:w-auto"
          onClick={() => {
            save({ ...draft, essential: true, decidedAt: new Date().toISOString() });
            toast("Preferências de cookies salvas neste dispositivo.");
          }}
        >
          Salvar preferências
        </button>
        <button
          type="button"
          className="sol-pill w-full text-sm sm:w-auto"
          onClick={() => {
            acceptAll();
            toast("Todas as categorias foram autorizadas neste dispositivo.");
          }}
        >
          Aceitar todos
        </button>
      </div>
    </div>
  );
}
