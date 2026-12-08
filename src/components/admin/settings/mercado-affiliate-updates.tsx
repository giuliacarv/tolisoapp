import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { prepareMercadoAffiliateUpdates } from "@/services/admin-service";

const scopes = {
  new: "Somente novas ofertas",
  selected: "Selecionar ofertas existentes",
  all: "Todas as ofertas existentes",
} as const;
type Scope = keyof typeof scopes;

export function MercadoAffiliateUpdates({
  active,
  hasUnsavedIds,
  configurationId,
  targets,
  onRefresh,
}: {
  active: boolean;
  hasUnsavedIds: boolean;
  configurationId: string;
  targets: readonly { key: string; name: string }[];
  onRefresh: () => Promise<unknown>;
}) {
  const [scope, setScope] = useState<Scope>("new");
  const [selected, setSelected] = useState(() => new Set<string>());
  const [feedback, setFeedback] = useState<Awaited<
    ReturnType<typeof prepareMercadoAffiliateUpdates>
  > | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const chosenIds = targets.filter(({ key }) => selected.has(key)).map(({ key }) => key);
  const count = scope === "all" ? targets.length : chosenIds.length;

  async function prepare() {
    if (pending.current || scope === "new" || !active || hasUnsavedIds || !count) return;
    pending.current = true;
    setBusy(true);
    setFeedback(null);
    try {
      const data =
        scope === "all"
          ? { scope, expectedConfigurationId: configurationId }
          : { scope, expectedConfigurationId: configurationId, ids: chosenIds };
      const response = await prepareMercadoAffiliateUpdates({ data });
      setFeedback(response);
      if (response.ok) await onRefresh().catch(() => undefined);
    } catch {
      setFeedback({
        ok: false,
        message: "Não foi possível confirmar a atualização. Tente novamente.",
      });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <fieldset disabled={busy} className="space-y-3 rounded-lg border border-border p-3">
      <legend className="px-1 text-sm font-semibold">Alcance da atualização dos links</legend>
      <p className="text-xs text-muted-foreground">
        Salve os identificadores acima. Eles passam a valer para as novas gerações de links. Para
        alterar ofertas existentes, prepare rascunhos e revise os links na fila de ofertas.
      </p>
      <div className="space-y-2">
        {(Object.keys(scopes) as Scope[]).map((value) => (
          <label key={value} className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="mercado-affiliate-update-scope"
              checked={scope === value}
              className="size-4 accent-primary"
              onChange={() => {
                setScope(value);
                setFeedback(null);
              }}
            />
            {scopes[value]}
          </label>
        ))}
      </div>
      {scope === "selected" && targets.length > 0 ? (
        <div className="max-h-52 space-y-2 overflow-y-auto rounded-md border border-border p-2">
          {targets.map(({ key, name }) => (
            <label key={key} className="flex items-start gap-2 break-words text-sm">
              <input
                type="checkbox"
                checked={selected.has(key)}
                className="mt-0.5 size-4 shrink-0 accent-primary"
                onChange={(event) => {
                  const next = new Set(selected);
                  if (event.target.checked) next.add(key);
                  else next.delete(key);
                  setSelected(next);
                }}
              />
              {name || key}
            </label>
          ))}
        </div>
      ) : null}
      {scope !== "new" ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground" role="status">
            {count} oferta(s) no alcance.{" "}
            {hasUnsavedIds
              ? "Salve primeiro os novos identificadores."
              : active
                ? "A revisão e a publicação ocorrem pela fila de ofertas."
                : "Atualização de ofertas existentes aguarda homologação e ativação."}
          </p>
          <button
            type="button"
            disabled={!active || hasUnsavedIds || count === 0}
            className="min-h-9 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
            onClick={() => void prepare()}
          >
            {busy ? "Preparando rascunhos…" : "Preparar atualização de links"}
          </button>
        </div>
      ) : null}
      {feedback ? (
        <div role={feedback.ok ? "status" : "alert"} className="space-y-1 text-sm">
          {feedback.ok ? (
            <>
              <p>
                {feedback.prepared} rascunho(s) preparado(s), {feedback.unchanged} já atualizado(s)
                e {feedback.skipped} com pendência de origem ou versão.
              </p>
              {feedback.prepared ? (
                <Link to="/admin/ofertas" className="text-primary underline">
                  Abrir fila de ofertas
                </Link>
              ) : null}
            </>
          ) : (
            <p className="text-destructive">{feedback.message}</p>
          )}
        </div>
      ) : null}
    </fieldset>
  );
}
