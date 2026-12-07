import { BarChart3 } from "lucide-react";

import { OperatingCostsForm } from "@/components/admin/operating-costs-form";
import type { OperatingCostSettings, OperationalMetrics } from "@/domain/admin/types";

interface CostsTelemetrySectionProps {
  readonly operatingCosts: OperatingCostSettings;
  readonly metrics: OperationalMetrics;
  readonly canManage: boolean;
  readonly onSaveOperatingCosts: (value: OperatingCostSettings) => Promise<void>;
}

export function CostsTelemetrySection({
  operatingCosts,
  metrics,
  canManage,
  onSaveOperatingCosts,
}: CostsTelemetrySectionProps) {
  const formattedCostPerOffer =
    metrics.estimatedCostPerValidOfferBrl !== null
      ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
          metrics.estimatedCostPerValidOfferBrl,
        )
      : "Ainda não calculado";

  return (
    <div className="space-y-6">
      <OperatingCostsForm
        value={operatingCosts}
        disabled={!canManage}
        onSave={onSaveOperatingCosts}
      />

      <section
        aria-labelledby="heading-telemetry-real"
        className="rounded-xl border border-border bg-card p-5"
      >
        <div className="border-b border-border pb-4">
          <h2
            id="heading-telemetry-real"
            className="flex items-center gap-2 text-base font-semibold text-foreground"
          >
            <BarChart3 className="size-4 text-[var(--sol-strong)]" aria-hidden />
            Telemetria operacional medida
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Indicadores calculados exclusivamente a partir de capturas, edições e publicações
            efetivamente registradas neste ambiente.
          </p>
        </div>

        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-lg border border-border bg-background p-3.5">
            <dt className="text-[0.7rem] font-semibold text-muted-foreground">
              Custo estimado / oferta hoje
            </dt>
            <dd className="mt-1 text-base font-semibold tabular-nums text-foreground">
              {formattedCostPerOffer}
            </dd>
          </div>

          <div className="rounded-lg border border-border bg-background p-3.5">
            <dt className="text-[0.7rem] font-semibold text-muted-foreground">Tempo medido hoje</dt>
            <dd className="mt-1 text-base font-semibold tabular-nums text-foreground">
              {metrics.observedEditingMinutesToday} min
            </dd>
          </div>

          <div className="rounded-lg border border-border bg-background p-3.5">
            <dt className="text-[0.7rem] font-semibold text-muted-foreground">
              Sucesso da extração
            </dt>
            <dd className="mt-1 text-base font-semibold tabular-nums text-foreground">
              {metrics.extractionSuccessRate !== null
                ? `${metrics.extractionSuccessRate}%`
                : "Sem medições"}
            </dd>
          </div>

          <div className="rounded-lg border border-border bg-background p-3.5">
            <dt className="text-[0.7rem] font-semibold text-muted-foreground">
              Preenchimento automático
            </dt>
            <dd className="mt-1 text-base font-semibold tabular-nums text-foreground">
              {metrics.autoFillRatePercent !== null
                ? `${metrics.autoFillRatePercent}%`
                : "Sem medições"}
            </dd>
          </div>

          <div className="rounded-lg border border-border bg-background p-3.5">
            <dt className="text-[0.7rem] font-semibold text-muted-foreground">
              Duplicidades resolvidas
            </dt>
            <dd className="mt-1 text-base font-semibold tabular-nums text-foreground">
              {metrics.duplicatesAvoidedCount}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
