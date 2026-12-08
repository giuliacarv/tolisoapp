import { useEffect, useMemo, useState } from "react";
import { Plus, RotateCcw, Save, ShieldCheck, Trash2 } from "lucide-react";

import {
  ADMIN_SOURCE_CANDIDATES,
  createDefaultSourceCapabilityReview,
  createDefaultSourceRegistrySettings,
  evaluateSourceCapabilityReview,
  type AdminSourceId,
  type AdminSourceRegistrySettings,
} from "@/domain/admin/source-registry";
import {
  SOURCE_CAPABILITIES,
  SOURCE_CAPABILITY_PROOF_FIELDS,
  type SourceCapability,
  type SourceCapabilityProof,
  type SourceCapabilityProofField,
  type SourceCapabilityProofStatus,
} from "@/domain/admin/ingestion";
import type { AdminWorkspaceSettings } from "@/domain/admin/types";

interface SourceRegistrySettingsSectionProps {
  readonly settings: AdminWorkspaceSettings;
  readonly canManage: boolean;
  readonly busy: boolean;
  readonly onSave: (next: AdminWorkspaceSettings, message: string) => Promise<boolean>;
}

const CAPABILITY_LABELS: Readonly<Record<string, string>> = {
  resolveProduct: "Consultar produto por identificador",
  searchProducts: "Pesquisar produtos",
  readFeed: "Ler feed de produtos",
  listChanges: "Listar alterações",
  product_catalog: "Consultar catálogo de produtos",
  product_feed: "Ler feed de produtos",
  product_api: "Consultar API de produtos",
  affiliate_links: "Consultar links afiliados",
};

const PROOF_LABELS: Record<SourceCapabilityProofField, string> = {
  channelEligibility: "Elegibilidade do canal",
  accessApproval: "Aprovação de acesso",
  sampleAccess: "Acesso a uma amostra",
  affiliateLink: "Uso e preservação do link afiliado",
  titleRights: "Uso de títulos",
  priceRights: "Uso de preços e condições",
  imageRights: "Uso de imagens",
  retentionPolicy: "Retenção e cache",
  rateLimits: "Limites e cadência",
  documentedCost: "Custos documentados",
};

const PROOF_STATUS_LABELS: Record<SourceCapabilityProofStatus, string> = {
  unknown: "Sem evidência",
  confirmed: "Confirmado",
  rejected: "Não permitido",
};

const CONNECTION_LABELS = {
  not_tested: "Não testada",
  ok: "Conectada",
  unauthorized: "Sem autenticação",
  forbidden: "Acesso negado",
  rate_limited: "Limite atingido",
  not_found: "Recurso não encontrado",
  unavailable: "Indisponível",
  unsupported: "Não suportada",
} as const;

function proofStatus(proof: SourceCapabilityProof): SourceCapabilityProofStatus {
  return proof.status;
}

function proofReference(proof: SourceCapabilityProof): string {
  return "evidenceReference" in proof ? proof.evidenceReference : "";
}

function sourceName(sourceId: AdminSourceId): string {
  return ADMIN_SOURCE_CANDIDATES.find((source) => source.id === sourceId)?.name ?? sourceId;
}

function capabilityLabel(capability: SourceCapability): string {
  return CAPABILITY_LABELS[capability] ?? "Capacidade " + capability;
}

export function SourceRegistrySettingsSection({
  settings,
  canManage,
  busy,
  onSave,
}: SourceRegistrySettingsSectionProps) {
  const [draft, setDraft] = useState<AdminSourceRegistrySettings>(settings.sourceRegistry);
  const [pendingCapability, setPendingCapability] = useState<
    Record<AdminSourceId, SourceCapability | "">
  >({ awin: "", mercado_livre: "" });

  useEffect(() => {
    setDraft(settings.sourceRegistry);
  }, [settings.sourceRegistry]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(settings.sourceRegistry),
    [draft, settings.sourceRegistry],
  );

  function updateSource(
    sourceId: AdminSourceId,
    update: (
      source: AdminSourceRegistrySettings["sources"][number],
    ) => AdminSourceRegistrySettings["sources"][number],
  ) {
    setDraft((current) => ({
      ...current,
      sources: current.sources.map((source) =>
        source.sourceId === sourceId ? update(source) : source,
      ),
    }));
  }

  function addCapability(sourceId: AdminSourceId) {
    const capability = pendingCapability[sourceId];
    if (!capability || busy || !canManage) return;
    updateSource(sourceId, (source) => ({
      ...source,
      capabilities: [...source.capabilities, createDefaultSourceCapabilityReview(capability)],
    }));
    setPendingCapability((current) => ({ ...current, [sourceId]: "" }));
  }

  function removeCapability(sourceId: AdminSourceId, capability: SourceCapability) {
    const message =
      "Remover a ficha de " +
      capabilityLabel(capability) +
      " para " +
      sourceName(sourceId) +
      "? A ficha e as referências serão removidas do registro ao salvar.";
    if (busy || !canManage || !window.confirm(message)) return;
    updateSource(sourceId, (source) => ({
      ...source,
      capabilities: source.capabilities.filter((entry) => entry.capability !== capability),
    }));
  }

  function updateProof(
    sourceId: AdminSourceId,
    capability: SourceCapability,
    field: SourceCapabilityProofField,
    update: (proof: SourceCapabilityProof) => SourceCapabilityProof,
  ) {
    updateSource(sourceId, (source) => ({
      ...source,
      capabilities: source.capabilities.map((entry) =>
        entry.capability === capability
          ? { ...entry, proofs: { ...entry.proofs, [field]: update(entry.proofs[field]) } }
          : entry,
      ),
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage || busy || !isDirty) return;
    await onSave({ ...settings, sourceRegistry: draft }, "Registro de fontes atualizado.");
  }

  return (
    <section
      aria-labelledby="heading-source-registry"
      className="rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2
            id="heading-source-registry"
            className="flex items-center gap-2 text-base font-semibold text-foreground"
          >
            <ShieldCheck className="size-4 text-[var(--sol-strong)]" aria-hidden />
            Fontes e evidências de acesso
          </h2>
          <p className="mt-0.5 max-w-2xl text-xs text-muted-foreground">
            Registre o que cada fonte permite e a evidência correspondente. Esta ficha não testa
            conexão nem libera captura automática.
          </p>
        </div>

        {canManage ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (
                window.confirm(
                  "Limpar todas as fichas e referências? A alteração só será aplicada após salvar.",
                )
              ) {
                setDraft(createDefaultSourceRegistrySettings());
              }
            }}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-muted-foreground hover:text-foreground disabled:opacity-60"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            Restaurar fichas vazias
          </button>
        ) : null}
      </div>

      {!canManage ? (
        <p
          role="status"
          className="mt-4 rounded-lg border border-border bg-secondary/60 p-3 text-xs text-muted-foreground"
        >
          Somente o perfil Owner pode alterar as evidências de acesso.
        </p>
      ) : null}

      <form onSubmit={(event) => void handleSubmit(event)} className="mt-4 space-y-4">
        {ADMIN_SOURCE_CANDIDATES.map((sourceDefinition) => {
          const source = draft.sources.find((entry) => entry.sourceId === sourceDefinition.id);
          if (!source) return null;
          const availableCapabilities = SOURCE_CAPABILITIES.filter(
            (capability) => !source.capabilities.some((entry) => entry.capability === capability),
          );

          return (
            <article
              key={source.sourceId}
              aria-labelledby={"source-heading-" + source.sourceId}
              className="rounded-lg border border-border bg-background p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3
                    id={"source-heading-" + source.sourceId}
                    className="text-sm font-semibold text-foreground"
                  >
                    {sourceDefinition.name}
                  </h3>
                  <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
                    {sourceDefinition.kind} · candidata à avaliação
                  </p>
                </div>
                <span className="rounded-full border border-border px-2.5 py-1 text-[0.6875rem] font-semibold text-muted-foreground">
                  {source.capabilities.length === 0
                    ? "Nenhuma capacidade comprovada"
                    : source.capabilities.length + " ficha(s) em avaliação"}
                </span>
              </div>

              <p className="mt-3 rounded-md bg-secondary/60 px-3 py-2 text-[0.7rem] leading-relaxed text-muted-foreground">
                A existência de links de afiliado ou de uma resposta técnica não confirma
                autorização para usar catálogo, preços ou imagens.
              </p>

              {source.capabilities.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {source.capabilities.map((review) => {
                    const assessment = evaluateSourceCapabilityReview(review);
                    const assessmentLabel =
                      assessment === "approved"
                        ? "Evidências completas"
                        : assessment === "rejected"
                          ? "Há uma restrição registrada"
                          : "Evidência incompleta";

                    return (
                      <details
                        key={review.capability}
                        className="group rounded-lg border border-border bg-card"
                      >
                        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                          <span>{capabilityLabel(review.capability)}</span>
                          <span className="flex items-center gap-2">
                            <span className="text-[0.6875rem] font-medium text-muted-foreground">
                              {assessmentLabel}
                            </span>
                            <span className="rounded-full bg-secondary px-2 py-0.5 text-[0.65rem] text-muted-foreground">
                              Conexão: {CONNECTION_LABELS[review.connection]}
                            </span>
                          </span>
                        </summary>

                        <div className="border-t border-border px-3 py-3">
                          <p className="mb-3 text-[0.7rem] leading-relaxed text-muted-foreground">
                            A conexão fica pendente até existir um teste técnico autorizado para
                            esta capacidade. Não registre credenciais ou links privados.
                          </p>
                          <div className="grid gap-x-4 gap-y-3 md:grid-cols-2">
                            {SOURCE_CAPABILITY_PROOF_FIELDS.map((field) => {
                              const proof = review.proofs[field];
                              const status = proofStatus(proof);
                              const reference = proofReference(proof);
                              const referenceIsMissing = status !== "unknown" && !reference.trim();
                              const statusId =
                                "source-" + source.sourceId + "-" + review.capability + "-" + field;
                              const referenceId = statusId + "-reference";

                              return (
                                <div
                                  key={field}
                                  className="min-w-0 rounded-md border border-border p-3"
                                >
                                  <label
                                    htmlFor={statusId}
                                    className="block text-[0.7rem] font-semibold text-foreground"
                                  >
                                    {PROOF_LABELS[field]}
                                  </label>
                                  <select
                                    id={statusId}
                                    disabled={!canManage || busy}
                                    value={status}
                                    onChange={(event) => {
                                      const nextStatus = event.target.value;
                                      if (
                                        nextStatus !== "unknown" &&
                                        nextStatus !== "confirmed" &&
                                        nextStatus !== "rejected"
                                      ) {
                                        return;
                                      }
                                      updateProof(
                                        source.sourceId,
                                        review.capability,
                                        field,
                                        (old) =>
                                          nextStatus === "unknown"
                                            ? { status: "unknown" }
                                            : {
                                                status: nextStatus,
                                                evidenceReference: proofReference(old),
                                              },
                                      );
                                    }}
                                    className="mt-1.5 min-h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs text-foreground disabled:opacity-60"
                                  >
                                    {Object.entries(PROOF_STATUS_LABELS).map(([value, label]) => (
                                      <option key={value} value={value}>
                                        {label}
                                      </option>
                                    ))}
                                  </select>

                                  {status !== "unknown" ? (
                                    <div className="mt-2">
                                      <label
                                        htmlFor={referenceId}
                                        className="block text-[0.6875rem] font-medium text-muted-foreground"
                                      >
                                        Referência HTTPS
                                      </label>
                                      <input
                                        id={referenceId}
                                        type="url"
                                        inputMode="url"
                                        autoComplete="off"
                                        disabled={!canManage || busy}
                                        value={reference}
                                        onChange={(event) =>
                                          updateProof(
                                            source.sourceId,
                                            review.capability,
                                            field,
                                            (old) =>
                                              "evidenceReference" in old
                                                ? {
                                                    ...old,
                                                    evidenceReference: event.target.value,
                                                  }
                                                : {
                                                    status: status as "confirmed" | "rejected",
                                                    evidenceReference: event.target.value,
                                                  },
                                          )
                                        }
                                        aria-invalid={referenceIsMissing || undefined}
                                        aria-describedby={
                                          referenceIsMissing ? referenceId + "-hint" : undefined
                                        }
                                        placeholder="https://..."
                                        className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs text-foreground placeholder:text-muted-foreground disabled:opacity-60"
                                      />
                                      {referenceIsMissing ? (
                                        <p
                                          id={referenceId + "-hint"}
                                          className="mt-1 text-[0.6875rem] text-destructive"
                                        >
                                          Adicione uma referência antes de salvar esta decisão.
                                        </p>
                                      ) : null}
                                    </div>
                                  ) : null}
                                </div>
                              );
                            })}
                          </div>
                          {canManage ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => removeCapability(source.sourceId, review.capability)}
                              className="mt-3 inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-[0.7rem] font-semibold text-muted-foreground hover:border-destructive/40 hover:text-destructive disabled:opacity-60"
                            >
                              <Trash2 className="size-3.5" aria-hidden />
                              Remover ficha
                            </button>
                          ) : null}
                        </div>
                      </details>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-3 text-xs text-muted-foreground">
                  Nenhuma capacidade técnica foi testada ou aprovada para esta fonte.
                </p>
              )}

              {canManage && availableCapabilities.length > 0 ? (
                <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-border pt-3">
                  <div className="min-w-[14rem] flex-1">
                    <label
                      htmlFor={"source-capability-" + source.sourceId}
                      className="block text-[0.7rem] font-semibold text-foreground"
                    >
                      Capacidade a documentar
                    </label>
                    <select
                      id={"source-capability-" + source.sourceId}
                      disabled={busy}
                      value={pendingCapability[source.sourceId]}
                      onChange={(event) => {
                        const value = event.target.value;
                        setPendingCapability((current) => ({
                          ...current,
                          [source.sourceId]: SOURCE_CAPABILITIES.includes(value as SourceCapability)
                            ? (value as SourceCapability)
                            : "",
                        }));
                      }}
                      className="mt-1.5 min-h-9 w-full rounded-lg border border-input bg-card px-2.5 text-xs text-foreground disabled:opacity-60"
                    >
                      <option value="">Selecione uma capacidade</option>
                      {availableCapabilities.map((capability) => (
                        <option key={capability} value={capability}>
                          {capabilityLabel(capability)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={busy || !pendingCapability[source.sourceId]}
                    onClick={() => addCapability(source.sourceId)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary/70 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Plus className="size-3.5" aria-hidden />
                    Adicionar ficha
                  </button>
                </div>
              ) : null}
            </article>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="max-w-2xl text-[0.7rem] leading-relaxed text-muted-foreground">
            As fichas ficam no workspace administrativo. Não informe chaves, tokens, dados pessoais
            ou referências com parâmetros privados.
          </p>
          {canManage ? (
            <button
              type="submit"
              disabled={busy || !isDirty}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save className="size-3.5" aria-hidden />
              {busy ? "Salvando..." : "Salvar evidências"}
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
