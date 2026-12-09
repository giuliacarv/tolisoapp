/**
 * AUDITORIA E HISTÓRICO — CENTRAL INTELIGENTE DE OPERAÇÕES (SOLARIS)
 * ---------------------------------------------------------------------------
 * Trilha cronológica append-only de eventos operacionais. Nunca exibe segredos,
 * tokens ou PII de consumidores.
 */

import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Activity, Search, Shield } from "lucide-react";

import { useAdminOutlet } from "@/components/admin/admin-context";
import { AdminShell } from "@/components/admin/admin-shell";
import type { CatalogEventRecord } from "@/domain/admin/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/atividade")({
  component: AdminAtividadeRoute,
});

type EntityFilter =
  | "all"
  | "offer"
  | "capture"
  | "coupon"
  | "blog"
  | "store"
  | "category"
  | "media"
  | "settings"
  | "ai";

const ENTITY_CHIPS: { readonly id: EntityFilter; readonly label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "offer", label: "Ofertas" },
  { id: "capture", label: "Capturas" },
  { id: "coupon", label: "Cupons" },
  { id: "blog", label: "Blog" },
  { id: "store", label: "Lojas" },
  { id: "category", label: "Categorias" },
  { id: "media", label: "Mídia" },
  { id: "settings", label: "Configurações" },
  { id: "ai", label: "IA" },
];

const ENTITY_LABELS: Record<CatalogEventRecord["entityType"], string> = {
  offer: "Oferta",
  capture: "Captura",
  product: "Produto",
  coupon: "Cupom",
  blog: "Blog",
  store: "Loja",
  category: "Categoria",
  media: "Mídia",
  settings: "Configurações",
  ai: "IA",
};

function formatEventVersion(event: CatalogEventRecord): string {
  const parts: string[] = [];
  if (typeof event.publicVersion === "number") {
    parts.push(`v${event.publicVersion} pub`);
  }
  if (typeof event.draftVersion === "number") {
    parts.push(`v${event.draftVersion} rasc`);
  }
  return parts.length > 0 ? parts.join(" · ") : "—";
}

function AdminAtividadeRoute() {
  const { snapshot, onSwitchLocalPersona, switchingPersona } = useAdminOutlet();
  const [entityFilter, setEntityFilter] = useState<EntityFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const countsByEntity = useMemo(() => {
    const counts: Record<EntityFilter, number> = {
      all: snapshot.events.length,
      offer: 0,
      capture: 0,
      coupon: 0,
      blog: 0,
      store: 0,
      category: 0,
      media: 0,
      settings: 0,
      ai: 0,
    };
    for (const ev of snapshot.events) {
      if (ev.entityType in counts) {
        counts[ev.entityType as Exclude<EntityFilter, "all">] += 1;
      }
    }
    return counts;
  }, [snapshot.events]);

  const filteredEvents = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return snapshot.events.filter((ev) => {
      if (entityFilter !== "all" && ev.entityType !== entityFilter) return false;
      if (!needle) return true;
      const entityLabel = ENTITY_LABELS[ev.entityType] ?? ev.entityType;
      const roleLabel = ev.actorRole === "owner" ? "gestor" : "editor";
      return [
        ev.actorName,
        roleLabel,
        ev.action,
        ev.entityType,
        entityLabel,
        ev.entityId,
        ev.reason,
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [snapshot.events, entityFilter, searchQuery]);

  return (
    <AdminShell
      operator={snapshot.operator}
      metrics={snapshot.metrics}
      onSwitchLocalPersona={onSwitchLocalPersona}
      switchingPersona={switchingPersona}
      title="Auditoria e histórico"
      subtitle="Registro imutável (append-only) de capturas, edições, conferências, publicações e alterações operacionais."
    >
      <div className="space-y-6">
        {/* Filtros e busca */}
        <section
          aria-label="Filtrar eventos de auditoria"
          className="rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
        >
          <div className="flex flex-col gap-4">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filtrar por tipo de entidade"
            >
              {ENTITY_CHIPS.map((chip) => {
                const active = entityFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setEntityFilter(chip.id)}
                    className={cn(
                      "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-foreground hover:bg-secondary/80",
                    )}
                  >
                    <span>{chip.label}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[0.6875rem] tabular-nums",
                        active
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-card text-muted-foreground",
                      )}
                    >
                      {countsByEntity[chip.id]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-xl">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Buscar eventos por ação, operador, entidade ou motivo"
                  placeholder="Buscar por ação, operador, ID da entidade ou motivo…"
                  className="min-h-9 w-full rounded-lg border border-input bg-background pl-10 pr-4 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                />
              </div>

              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Shield className="size-3.5 text-saving" aria-hidden />
                <span className="tabular-nums">
                  {filteredEvents.length} de {snapshot.events.length} registro(s) · sem segredos ou
                  dados de consumidores
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* Tabela / feed cronológico */}
        {filteredEvents.length === 0 ? (
          <section className="rounded-xl border border-border bg-card p-8 text-center shadow-sm">
            <div className="mx-auto grid size-12 place-items-center rounded-xl bg-[var(--sol-soft)] text-[var(--sol-strong)]">
              <Activity className="size-6" aria-hidden />
            </div>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              Nenhum evento encontrado
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-muted-foreground">
              {snapshot.events.length === 0
                ? "As ações realizadas no painel (capturas, edições, conferências, publicações e configurações) aparecem aqui automaticamente."
                : "Limpe o filtro de entidade ou o termo de busca para visualizar outros registros."}
            </p>
            {entityFilter !== "all" || searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setEntityFilter("all");
                  setSearchQuery("");
                }}
                className="mt-4 inline-flex min-h-9 items-center rounded-lg border border-border bg-secondary px-3.5 text-xs font-semibold text-foreground hover:bg-secondary/70"
              >
                Limpar filtros
              </button>
            ) : null}
          </section>
        ) : (
          <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            {/* Cartões empilhados no celular (zero scroll horizontal) */}
            <ul className="divide-y divide-border md:hidden">
              {filteredEvents.map((ev) => {
                const timestampMs = Date.parse(ev.createdAt);
                const formattedTime = Number.isFinite(timestampMs)
                  ? new Date(timestampMs).toLocaleString("pt-BR")
                  : ev.createdAt;
                const entityLabel = ENTITY_LABELS[ev.entityType] ?? ev.entityType;
                const versionText = formatEventVersion(ev);

                return (
                  <li key={ev.id} className="space-y-2 px-4 py-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <code className="rounded-md bg-secondary px-2 py-0.5 font-mono text-[0.7rem] font-semibold text-foreground">
                        {ev.action}
                      </code>
                      <span className="text-[0.6875rem] tabular-nums text-muted-foreground">
                        {formattedTime}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-foreground">
                        {ev.actorName || "Operador"}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-md px-1.5 py-0.5 text-[0.65rem] font-semibold",
                          ev.actorRole === "owner"
                            ? "bg-[var(--sol-soft)] text-[var(--sol-strong)]"
                            : "bg-secondary text-muted-foreground",
                        )}
                      >
                        {ev.actorRole === "owner" ? "Gestor" : "Editor"}
                      </span>
                      <span aria-hidden className="text-muted-foreground">
                        ·
                      </span>
                      <span className="font-medium text-foreground">{entityLabel}</span>
                      {versionText !== "—" ? (
                        <span className="font-mono text-[0.6875rem] tabular-nums text-muted-foreground">
                          ({versionText})
                        </span>
                      ) : null}
                    </div>

                    <p className="truncate font-mono text-[0.6875rem] text-muted-foreground">
                      {ev.entityId}
                    </p>

                    {ev.reason ? (
                      <p className="text-foreground/90 leading-snug">{ev.reason}</p>
                    ) : null}
                  </li>
                );
              })}
            </ul>

            {/* Tabela completa em tablet/desktop */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[46rem] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-secondary/50 text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th scope="col" className="px-4 py-3">
                      Data / Hora
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Operador
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Ação
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Entidade
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Versão
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Motivo / Detalhe
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredEvents.map((ev) => {
                    const timestampMs = Date.parse(ev.createdAt);
                    const formattedTime = Number.isFinite(timestampMs)
                      ? new Date(timestampMs).toLocaleString("pt-BR")
                      : ev.createdAt;
                    const entityLabel = ENTITY_LABELS[ev.entityType] ?? ev.entityType;

                    return (
                      <tr key={ev.id} className="transition-colors hover:bg-secondary/30">
                        <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums text-muted-foreground">
                          {formattedTime}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-foreground">
                              {ev.actorName || "Operador"}
                            </span>
                            <span
                              className={cn(
                                "inline-flex items-center rounded-full px-2 py-0.5 text-[0.65rem] font-semibold",
                                ev.actorRole === "owner"
                                  ? "bg-[var(--sol-soft)] text-[var(--sol-strong)]"
                                  : "bg-secondary text-muted-foreground",
                              )}
                            >
                              {ev.actorRole === "owner" ? "Gestor" : "Editor"}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <code className="rounded-md bg-secondary px-2 py-0.5 font-mono text-[0.7rem] font-semibold text-foreground">
                            {ev.action}
                          </code>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="font-semibold text-foreground">{entityLabel}</span>
                          <code className="ml-1.5 font-mono text-[0.7rem] text-muted-foreground">
                            {ev.entityId}
                          </code>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-[0.7rem] tabular-nums text-muted-foreground">
                          {formatEventVersion(ev)}
                        </td>
                        <td className="max-w-md px-4 py-3 text-foreground/90">
                          {ev.reason || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </AdminShell>
  );
}
