import { useEffect, useState } from "react";
import { DollarSign, Loader2, Save } from "lucide-react";

import type { OperatingCostSettings } from "@/domain/admin/types";

export function OperatingCostsForm({
  value,
  disabled,
  onSave,
}: {
  value: OperatingCostSettings;
  disabled: boolean;
  onSave: (value: OperatingCostSettings) => Promise<void>;
}) {
  const [draft, setDraft] = useState(value);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const fields = [
    ["hourlyRateBrl", "Custo por hora de operação (R$)", "Ex.: 45.00"],
    ["infrastructureDailyBrl", "Infraestrutura por dia (R$)", "Ex.: 5.00"],
    ["usdToBrl", "Câmbio informado (R$ por US$)", "Ex.: 5.80"],
  ] as const;

  return (
    <section
      aria-labelledby="heading-operating-costs"
      className="rounded-xl border border-border bg-card p-5"
    >
      <div className="border-b border-border pb-4">
        <h2
          id="heading-operating-costs"
          className="flex items-center gap-2 text-base font-semibold text-foreground"
        >
          <DollarSign className="size-4 text-[var(--sol-strong)]" aria-hidden />
          Estimativa de custo por oferta
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Opcional. Usa os custos informados, reservas de IA e o tempo registrado no editor/revisão.
          Inclui pausas no editor; não mede pesquisa fora do app nem comprova economia de tempo.
        </p>
      </div>

      <form
        className="mt-4 space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setMessage("");
          setIsError(false);
          try {
            await onSave(draft);
            setMessage("Parâmetros de custo salvos com sucesso.");
          } catch (error) {
            setIsError(true);
            setMessage(error instanceof Error ? error.message : "Não foi possível salvar.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          {fields.map(([key, label, placeholder]) => (
            <label className="block text-xs font-semibold text-foreground" key={key}>
              {label}
              <input
                type="number"
                step="0.01"
                min={key === "usdToBrl" ? 0.01 : 0}
                disabled={disabled || busy}
                placeholder={placeholder}
                value={draft[key] ?? ""}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    [key]: event.target.value === "" ? null : Number(event.target.value),
                  })
                }
                className="mt-1.5 min-h-10 w-full rounded-lg border border-input bg-background px-3 text-xs tabular-nums text-foreground disabled:opacity-60"
              />
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p
            className={
              isError ? "text-xs font-semibold text-destructive" : "text-xs text-muted-foreground"
            }
            role={isError ? "alert" : "status"}
          >
            {message ||
              "Campos vazios mantêm a estimativa indisponível. Zero deve ser informado explicitamente quando aplicável."}
          </p>
          <button
            type="submit"
            disabled={disabled || busy}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Save className="size-3.5" aria-hidden />
            )}
            {busy ? "Salvando…" : "Salvar custos informados"}
          </button>
        </div>
      </form>
    </section>
  );
}
