/**
 * EDITOR INTELIGENTE ORIENTADO POR EXCEÇÕES — CENTRAL DE OPERAÇÕES
 * ---------------------------------------------------------------------------
 * - Preenche automaticamente o que o motor extraiu e prioriza exceções humanas.
 * - Adapta campos ao tipo de produto (físico, digital, assinatura, gratuito).
 * - Preserva edições humanas contra sobrescrita automática.
 * - Integra prévia privada (SolProductCard), mídia, reaproveitamento e revisão.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useBlocker } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  Box,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  FileEdit,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";

import { getAffiliateOriginalUrl, suggestAffiliateStore } from "@/domain/admin/affiliates";
import { AffiliateOfferFields } from "./affiliate-offer-fields";
import { buildSlugFromTitle, evaluateOfferReadiness } from "@/domain/admin/offer-validation";
import { calculateDeterministicDiscount, formatCentsBRL } from "@/domain/admin/pricing";
import type {
  AdminCategoryRecord,
  AdminDistributionSettings,
  AdminOperatorContext,
  AdminStoreRecord,
  CanonicalProductRecord,
  FreeOfferKind,
  OfferDraftPayload,
  OfferDraftRecord,
  ProductType,
  PublishedOfferRecord,
} from "@/domain/admin/types";
import { cn } from "@/lib/utils";
import { DraftStatusBadge, ProvenanceTag } from "./admin-badges";
import { DistributionPanel } from "./distribution-panel";
import { MediaManager } from "./media-manager";
import { OfferPreviewPanel } from "./offer-preview-panel";
import { ProductReusePicker } from "./product-reuse-picker";
import { PublishReviewDialog, type ReviewChecklistState } from "./publish-review-dialog";

interface OfferEditorProps {
  readonly draft: OfferDraftRecord;
  readonly existingPublicOffer?: PublishedOfferRecord | null;
  readonly stores: readonly AdminStoreRecord[];
  readonly categories: readonly AdminCategoryRecord[];
  readonly canonicalProducts: readonly CanonicalProductRecord[];
  readonly operator: AdminOperatorContext;
  readonly distributionSettings?: AdminDistributionSettings;
  readonly defaultOfferExpiryDays?: number;
  readonly hasNextInQueue?: boolean;
  readonly onSave: (input: {
    expectedVersion: number;
    payload: Partial<OfferDraftPayload>;
    observedEditingMs?: number;
    saveWithoutAffiliateGeneration?: boolean;
    resolvedConflictFields?: string[];
    acceptedAiFields?: string[];
    rejectedAiFields?: string[];
    catalogProductId?: string | null;
  }) => Promise<
    { ok: true; draft: OfferDraftRecord } | { ok: false; kind: string; message: string }
  >;
  readonly onSaveAndNext?: (payload: Partial<OfferDraftPayload>) => Promise<void>;
  readonly onConfirmReview: (input: {
    sourceUrl: string;
    permissionReference: string;
    checks: ReviewChecklistState;
    notes: string;
    observedReviewMs?: number;
  }) => Promise<{ ok: true } | { ok: false; message: string }>;
  readonly onPublish: () => Promise<{ ok: true } | { ok: false; message: string }>;
  readonly onReextractMissing?: () => Promise<
    { ok: true; message: string } | { ok: false; message: string }
  >;
  readonly onRunAiEnrichment?: () => Promise<
    { ok: true; message: string } | { ok: false; message: string }
  >;
  readonly onDuplicate?: () => Promise<void>;
  readonly onUploadMedia?: (input: {
    base64Data: string;
    declaredMimeType: string;
    altText: string;
  }) => Promise<{ ok: true; url: string } | { ok: false; message: string }>;
  readonly onReload?: () => void;
}

const PRODUCT_TYPES: {
  readonly value: ProductType;
  readonly label: string;
  readonly hint: string;
}[] = [
  { value: "physical", label: "Físico", hint: "Entrega, frete, variante e vendedor" },
  { value: "digital", label: "Digital / Curso / IA", hint: "Sem frete; licença ou acesso" },
  { value: "subscription", label: "Assinatura / Serviço", hint: "Ciclo de cobrança e renovação" },
  { value: "free", label: "Gratuito", hint: "Preço R$ 0,00 com modalidade explícita" },
];

const FREE_KINDS: { readonly value: FreeOfferKind; readonly label: string }[] = [
  { value: "free_forever", label: "Gratuito definitivo (sem cobrança)" },
  { value: "free_trial", label: "Teste grátis (pode cobrar após o prazo)" },
  { value: "freemium", label: "Freemium (plano base gratuito com extras pagos)" },
  { value: "free_with_subscription", label: "Gratuito para assinantes (ex.: Prime, Game Pass)" },
];

function toDatetimeLocalValue(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  // Converte para horário local do operador (America/Sao_Paulo no navegador do usuário)
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function fromDatetimeLocalValue(localVal: string): string {
  if (!localVal.trim()) return "";
  const parsed = new Date(localVal);
  return Number.isFinite(parsed.getTime()) ? parsed.toISOString() : "";
}

export function OfferEditor({
  draft: serverDraft,
  existingPublicOffer,
  stores,
  categories,
  canonicalProducts,
  operator,
  distributionSettings,
  defaultOfferExpiryDays,
  hasNextInQueue,
  onSave,
  onSaveAndNext,
  onConfirmReview,
  onPublish,
  onReextractMissing,
  onRunAiEnrichment,
  onDuplicate,
  onUploadMedia,
  onReload,
}: OfferEditorProps) {
  const [draft, setDraft] = useState(serverDraft);
  const saving = useRef(false);
  const savedNavigation = useRef(false);
  const editorFieldsRef = useRef<HTMLFieldSetElement>(null);
  const actionToolbarRef = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState<OfferDraftPayload>(draft.payload);
  const [affiliateBusy, setAffiliateBusy] = useState(false);
  const originalUrl = getAffiliateOriginalUrl(form);
  const suggestedStore = suggestAffiliateStore(originalUrl, stores);
  const applyGeneratedLink = useCallback((origin: string, storeId: string, url: string) => {
    setForm((previous) =>
      getAffiliateOriginalUrl(previous) === origin &&
      previous.storeId === storeId &&
      previous.affiliateMode === "automatic"
        ? { ...previous, affiliateUrl: url, affiliateGeneration: null }
        : previous,
    );
    setDirty(true);
  }, []);
  const [linkedProductId, setLinkedProductId] = useState<string | null>(draft.catalogProductId);
  const [resolvedConflicts, setResolvedConflicts] = useState<string[]>([]);
  const [acceptedAi, setAcceptedAi] = useState<string[]>([]);
  const [rejectedAi, setRejectedAi] = useState<string[]>([]);
  const editingStarted = useRef(Date.now());
  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error" | "conflict">(
    "idle",
  );
  const [savedAtLabel, setSavedAtLabel] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    kind: "ok" | "error" | "conflict";
    message: string;
  } | null>(null);
  const [exceptionOnlyMode, setExceptionOnlyMode] = useState(false);
  const [secondaryOpen, setSecondaryOpen] = useState(true);
  const [mobileTab, setMobileTab] = useState<"editor" | "preview" | "distribution">("editor");
  const [reuseOpen, setReuseOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewBusy, setReviewBusy] = useState<"review" | "publish" | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [extractBusy, setExtractBusy] = useState<"reextract" | "ai" | null>(null);
  const [newHighlight, setNewHighlight] = useState("");
  const [tagsInput, setTagsInput] = useState(draft.payload.tags.join(", "));

  // Background refreshes must not replace an operator's unsaved work.
  useEffect(() => {
    if (dirty || saving.current || serverDraft.version < draft.version) return;
    setDraft(serverDraft);
    setForm(serverDraft.payload);
    setLinkedProductId(serverDraft.catalogProductId);
    setTagsInput(serverDraft.payload.tags.join(", "));
    setResolvedConflicts([]);
    setAcceptedAi([]);
    setRejectedAi([]);
  }, [serverDraft, dirty, draft.version]);

  useEffect(() => {
    const fields = editorFieldsRef.current;
    const toolbar = actionToolbarRef.current;
    if (!fields || !toolbar) return;

    const syncToolbarSpace = () => {
      const reserve = Math.ceil(toolbar.getBoundingClientRect().height + 8);
      fields.style.setProperty("--offer-editor-toolbar-reserve", `${reserve}px`);
    };
    const scheduleToolbarSpaceSync = () => {
      window.requestAnimationFrame(syncToolbarSpace);
    };

    syncToolbarSpace();
    window.addEventListener("resize", scheduleToolbarSpaceSync);
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(syncToolbarSpace);
    observer?.observe(toolbar);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", scheduleToolbarSpaceSync);
    };
  }, []);

  useBlocker({
    shouldBlockFn: () =>
      dirty &&
      !savedNavigation.current &&
      !window.confirm("Há alterações não salvas. Sair sem salvar?"),
    enableBeforeUnload: () => dirty,
  });

  // Calcula prontidão em tempo real sobre o estado atual do formulário
  const workingDraft: OfferDraftRecord = useMemo(
    () => ({
      ...draft,
      catalogProductId: linkedProductId,
      payload: form,
      fieldConflicts: draft.fieldConflicts.map((c) =>
        resolvedConflicts.includes(c.field) ? { ...c, resolved: true } : c,
      ),
    }),
    [draft, form, linkedProductId, resolvedConflicts],
  );

  const readiness = useMemo(
    () => evaluateOfferReadiness(workingDraft, { stores, categories }),
    [workingDraft, stores, categories],
  );

  const storeMap = useMemo(() => new Map(stores.map((s) => [s.id, s])), [stores]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const currentStoreName = storeMap.get(form.storeId)?.name ?? "";
  const currentCategoryLabel = categoryMap.get(form.categoryId)?.label ?? "";
  const discount = calculateDeterministicDiscount(
    form.originalPrice,
    form.currentPrice,
    form.priceMode,
  );
  const isFree = form.priceMode === "free" || form.productType === "free";

  const blockerFieldSet = useMemo(
    () => new Set(readiness.blockers.map((b) => b.field)),
    [readiness.blockers],
  );

  const unresolvedConflicts = workingDraft.fieldConflicts.filter((c) => !c.resolved);
  const unreviewedAiFields = Object.entries(draft.fieldProvenance).filter(
    ([field, prov]) =>
      prov.source === "ai_suggested" &&
      !prov.accepted &&
      !acceptedAi.includes(field) &&
      !rejectedAi.includes(field),
  );

  function patchForm(patch: Partial<OfferDraftPayload>) {
    setForm((prev) => {
      const next = { ...prev, ...patch };
      if (
        prev.storeId !== next.storeId ||
        getAffiliateOriginalUrl(prev) !== getAffiliateOriginalUrl(next)
      ) {
        next.affiliateUrl = "";
        next.affiliateGeneration = null;
        if (prev.affiliateUrl && !prev.affiliateMode) next.affiliateMode = "manual";
        if (prev.storeId !== next.storeId) {
          next.affiliateMode = next.affiliateMode === "automatic" ? "manual" : next.affiliateMode;
          if (prev.storeId) next.affiliateProgram = "";
        }
      }
      if (patch.name !== undefined && (!prev.slug || prev.slug === buildSlugFromTitle(prev.name))) {
        next.slug = buildSlugFromTitle(patch.name);
      }
      if (patch.productType === "free") {
        next.priceMode = "free";
        next.currentPrice = 0;
      } else if (patch.productType && prev.productType === "free") {
        next.priceMode = "paid";
        next.freeOfferKind = null;
      }
      // Aplica predefinição da loja ao trocar loja se campos estiverem vazios
      if (patch.storeId && patch.storeId !== prev.storeId) {
        const st = storeMap.get(patch.storeId);
        if (st) {
          if (!next.affiliateProgram && st.defaultAffiliateProgram) {
            next.affiliateProgram = st.defaultAffiliateProgram;
          }
          if (!next.shippingInfo && next.productType === "physical" && st.defaultShippingPreset) {
            next.shippingInfo = st.defaultShippingPreset;
          }
        }
      }
      return next;
    });
    setDirty(true);
    setSaveState("idle");
  }

  async function handleSave(andNext = false, saveWithoutAffiliateGeneration = false) {
    if (saving.current || affiliateBusy) return false;
    saving.current = true;
    try {
      setSaveState("saving");
      setFeedbackBanner(null);
      const parsedTags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 15);
      const payloadToSave: Partial<OfferDraftPayload> = {
        ...form,
        tags: parsedTags,
      };

      const result = await onSave({
        expectedVersion: draft.version,
        saveWithoutAffiliateGeneration,
        payload: payloadToSave,
        observedEditingMs: Math.min(14_400_000, Date.now() - editingStarted.current),
        resolvedConflictFields: resolvedConflicts,
        acceptedAiFields: acceptedAi,
        rejectedAiFields: rejectedAi,
        catalogProductId: linkedProductId,
      });

      if (!result.ok) {
        setSaveState(result.kind === "conflict" ? "conflict" : "error");
        setFeedbackBanner({
          kind: result.kind === "conflict" ? "conflict" : "error",
          message: result.message,
        });
        return false;
      }

      setDraft(result.draft);
      setForm(result.draft.payload);
      setTagsInput(result.draft.payload.tags.join(", "));
      editingStarted.current = Date.now();
      setDirty(false);
      setSaveState("saved");
      const nowTime = new Date().toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setSavedAtLabel(nowTime);
      setFeedbackBanner({
        kind: "ok",
        message: `Rascunho v${result.draft.version} salvo com sucesso às ${nowTime}.`,
      });

      if (andNext && onSaveAndNext) {
        savedNavigation.current = true;
        await onSaveAndNext(payloadToSave);
      }
      return true;
    } catch {
      setSaveState("error");
      setFeedbackBanner({
        kind: "error",
        message:
          "Não foi possível confirmar o salvamento. Seus dados foram preservados. Tente novamente; se houver conflito, confira a versão salva antes de recarregar.",
      });
      return false;
    } finally {
      saving.current = false;
      savedNavigation.current = false;
    }
  }

  async function handleOpenReview() {
    if (dirty) {
      const saved = await handleSave(false);
      if (!saved) return;
    }
    setReviewError(null);
    setReviewOpen(true);
  }

  async function handleEnrichment(useAi: boolean) {
    if (dirty && !(await handleSave())) return;
    setExtractBusy(useAi ? "ai" : "reextract");
    try {
      const action = useAi ? onRunAiEnrichment : onReextractMissing;
      if (!action) return;
      const res = await action();
      setFeedbackBanner({ kind: res.ok ? "ok" : "error", message: res.message });
    } catch {
      setFeedbackBanner({
        kind: "error",
        message:
          "Não foi possível completar os dados. O rascunho salvo foi preservado. Tente novamente.",
      });
    } finally {
      setExtractBusy(null);
    }
  }

  function handleReuseProduct(product: CanonicalProductRecord) {
    setLinkedProductId(product.id);
    patchForm({
      name: product.canonicalName,
      brand: product.brand || form.brand,
      model: product.model || form.model,
      productType: product.productType,
      categoryId: product.defaultCategoryId || form.categoryId,
      description: product.baseDescription || form.description,
      imageUrl: product.baseImageUrl || form.imageUrl,
      gallery: product.gallery.length ? [...product.gallery] : form.gallery,
      tags: product.tags.length ? [...product.tags] : form.tags,
    });
    if (product.tags.length) setTagsInput(product.tags.join(", "));
    setFeedbackBanner({
      kind: "ok",
      message: `Produto base "${product.canonicalName}" vinculado. Preço, loja e validade continuam exclusivos desta oferta.`,
    });
  }

  function handleResolveConflict(field: string, value: string | number) {
    if (field === "currentPrice" && typeof value === "number") {
      patchForm({ currentPrice: value });
    } else if (field === "originalPrice" && typeof value === "number") {
      patchForm({ originalPrice: value });
    } else if (field === "name" && typeof value === "string") {
      patchForm({ name: value });
    }
    setResolvedConflicts((prev) => (prev.includes(field) ? prev : [...prev, field]));
  }

  function shouldShowField(field: string): boolean {
    if (!exceptionOnlyMode) return true;
    return (
      blockerFieldSet.has(field) ||
      unresolvedConflicts.some((c) => c.field === field) ||
      unreviewedAiFields.some(([f]) => f === field)
    );
  }

  const inputClass = (field: string) =>
    cn(
      "mt-1 h-10 w-full rounded-lg border bg-card px-3 text-sm text-foreground transition-colors",
      blockerFieldSet.has(field) ? "border-destructive/60 bg-destructive/[0.03]" : "border-input",
    );

  return (
    <fieldset
      ref={editorFieldsRef}
      disabled={saveState === "saving" || reviewBusy !== null || extractBusy !== null}
      className="min-w-0 space-y-5"
      style={{ paddingBottom: "var(--offer-editor-toolbar-reserve, 14rem)" }}
    >
      {/* Topo do Editor: Completude + Ações inteligentes */}
      <div className="rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <DraftStatusBadge status={workingDraft.status} />
              <span className="text-xs font-semibold text-muted-foreground">
                Versão v{draft.version}
              </span>
              {draft.publicId ? (
                <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
                  Editando oferta publicada ({draft.publicId})
                </span>
              ) : null}
              {readiness.blockers.length > 0 ? (
                <span className="rounded-full bg-[var(--sol-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--sol-strong)]">
                  {readiness.blockers.length} pendência(s)
                </span>
              ) : (
                <span className="rounded-full bg-saving/12 px-2.5 py-0.5 text-xs font-semibold text-saving">
                  Campos obrigatórios completos
                </span>
              )}
            </div>
            <h2 className="mt-2 truncate text-lg font-semibold text-foreground sm:text-xl">
              {form.name.trim() || "Novo cadastro de oferta"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setReuseOpen(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
            >
              <Box className="size-3.5 text-muted-foreground" aria-hidden />
              {linkedProductId ? "Trocar produto base" : "Reaproveitar produto"}
            </button>

            {onReextractMissing && form.sourceUrl ? (
              <button
                type="button"
                disabled={extractBusy !== null}
                onClick={() => void handleEnrichment(false)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary/70 disabled:opacity-50"
              >
                <RefreshCw
                  className={cn("size-3.5", extractBusy === "reextract" && "animate-spin")}
                  aria-hidden
                />
                Completar vazios da URL
              </button>
            ) : null}

            {onRunAiEnrichment ? (
              <button
                type="button"
                disabled={extractBusy !== null || !operator.aiEnabled}
                title={
                  operator.aiEnabled
                    ? `Organizar título, destaques e categoria com ${operator.aiProviderLabel} (${operator.aiModel})`
                    : "IA editorial desativada (configure Gemini, Groq, OpenRouter ou Ollama gratuito em Configurações)"
                }
                onClick={() => void handleEnrichment(true)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Sparkles className="size-3.5 text-accent" aria-hidden />
                {extractBusy === "ai"
                  ? "Enriquecendo…"
                  : operator.aiEnabled
                    ? "Sugerir com IA"
                    : "IA opcional (off)"}
              </button>
            ) : null}

            {onDuplicate ? (
              <button
                type="button"
                onClick={() => void onDuplicate()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
              >
                <Copy className="size-3.5 text-muted-foreground" aria-hidden />
                Duplicar
              </button>
            ) : null}
          </div>
        </div>

        {/* Barra determinística de completude */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-muted-foreground">
              Completude editorial ({readiness.completedChecks}/{readiness.totalChecks} critérios
              obrigatórios)
            </span>
            <span className="font-semibold tabular-nums text-foreground">
              {readiness.completenessPercent}%
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300",
                readiness.completenessPercent === 100 ? "bg-saving" : "bg-primary",
              )}
              style={{ width: `${readiness.completenessPercent}%` }}
            />
          </div>
        </div>

        {feedbackBanner ? (
          <div
            role={feedbackBanner.kind === "ok" ? "status" : "alert"}
            className={cn(
              "mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold",
              feedbackBanner.kind === "ok"
                ? "border-saving/25 bg-saving/10 text-saving"
                : "border-destructive/30 bg-destructive/10 text-destructive",
            )}
          >
            <span>{feedbackBanner.message}</span>
            {feedbackBanner.kind === "conflict" && onReload ? (
              <button
                type="button"
                onClick={() => {
                  if (!window.confirm("Descartar as alterações locais e carregar a versão salva?"))
                    return;
                  setDirty(false);
                  setSaveState("idle");
                  setFeedbackBanner(null);
                  onReload();
                }}
                className="rounded-lg bg-card px-2.5 py-1 text-xs font-semibold text-foreground underline"
              >
                Recarregar versão mais recente
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Abas mobile (Editor / Prévia / Distribuição) */}
      <div className="flex gap-1.5 rounded-lg border border-border bg-card p-1 lg:hidden">
        {(
          [
            { id: "editor", label: "Editor", icon: FileEdit },
            { id: "preview", label: "Prévia privada", icon: Eye },
            { id: "distribution", label: "Distribuição", icon: Send },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileTab(tab.id)}
              className={cn(
                "flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold",
                mobileTab === tab.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground",
              )}
            >
              <Icon className="size-3.5" aria-hidden />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Grid principal: Editor orientado por exceções (esquerda) + Prévia fixa (direita) */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_25rem]">
        <div className={cn("space-y-5", mobileTab !== "editor" && "hidden lg:block")}>
          {/* Painel: O que precisa da sua atenção */}
          {unresolvedConflicts.length > 0 ||
          readiness.blockers.length > 0 ||
          readiness.attentionItems.length > 0 ||
          unreviewedAiFields.length > 0 ? (
            <section
              aria-label="O que precisa da sua atenção"
              className="rounded-xl border border-[var(--sol)]/30 bg-card p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
                  <AlertTriangle className="size-4 text-[var(--sol-strong)]" aria-hidden />O que
                  precisa da sua atenção
                </h3>
                <button
                  type="button"
                  onClick={() => setExceptionOnlyMode((v) => !v)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
                    exceptionOnlyMode
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-secondary text-foreground hover:bg-secondary/70",
                  )}
                >
                  {exceptionOnlyMode ? "Mostrando só pendências" : "Focar só nas pendências"}
                </button>
              </div>

              {/* Divergências entre fontes */}
              {unresolvedConflicts.length > 0 ? (
                <div className="mt-3 space-y-2.5">
                  {unresolvedConflicts.map((conflict) => (
                    <div
                      key={conflict.field}
                      className="rounded-lg border border-destructive/25 bg-destructive/[0.04] p-3"
                    >
                      <p className="text-xs font-semibold text-destructive">
                        Divergência detectada em {conflict.label}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Métodos diferentes retornaram valores distintos. Escolha qual valor deve
                        prevalecer:
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {conflict.candidates.map((cand, idx) => (
                          <button
                            key={`${conflict.field}-${idx}`}
                            type="button"
                            onClick={() => handleResolveConflict(conflict.field, cand.value)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary/70"
                          >
                            <span>Usar {cand.displayValue}</span>
                            <span className="text-[0.6875rem] font-normal text-muted-foreground">
                              ({cand.method})
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              {/* Sugestões de IA para revisão explícita */}
              {unreviewedAiFields.length > 0 ? (
                <div className="mt-3 rounded-lg border border-accent/25 bg-accent/[0.04] p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-accent">
                    <Sparkles className="size-3.5" aria-hidden />
                    Sugestões opcionais de IA aguardando aprovação
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {unreviewedAiFields.map(([field]) => (
                      <div
                        key={field}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-xs"
                      >
                        <span className="font-semibold text-foreground">{field}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setAcceptedAi((prev) => [...prev, field]);
                            setDirty(true);
                            setSaveState("idle");
                          }}
                          className="font-semibold text-saving hover:underline"
                        >
                          Aceitar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectedAi((prev) => [...prev, field]);
                            setDirty(true);
                            setSaveState("idle");
                          }}
                          className="font-semibold text-destructive hover:underline"
                        >
                          Descartar
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Lista objetiva de bloqueios e atenções */}
              <ul className="mt-3 space-y-1.5 text-xs">
                {readiness.blockers.map((item, idx) => (
                  <li
                    key={`b-${item.field}-${idx}`}
                    className="flex items-start gap-2 text-foreground"
                  >
                    <span
                      className="mt-0.5 size-2 shrink-0 rounded-full bg-destructive"
                      aria-hidden
                    />
                    <span>{item.message}</span>
                  </li>
                ))}
                {readiness.attentionItems.map((item, idx) => (
                  <li
                    key={`a-${item.field}-${idx}`}
                    className="flex items-start gap-2 text-muted-foreground"
                  >
                    <span className="mt-0.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden />
                    <span>{item.message}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-saving/25 bg-saving/10 px-4 py-3 text-xs font-semibold text-saving">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="size-4 shrink-0" aria-hidden />
                Todos os dados obrigatórios estão preenchidos e conferidos para v{draft.version}.
              </span>
              <button
                type="button"
                onClick={() => void handleOpenReview()}
                className="rounded-lg bg-saving px-3 py-1.5 text-xs font-semibold text-white"
              >
                Publicar agora
              </button>
            </div>
          )}

          {/* Bloco 1: Tipo de produto e identificação */}
          <section className="rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <h3 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
              1. Tipo de oferta e identificação
            </h3>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PRODUCT_TYPES.map((pt) => {
                const active = form.productType === pt.value;
                return (
                  <button
                    key={pt.value}
                    type="button"
                    onClick={() => patchForm({ productType: pt.value })}
                    className={cn(
                      "rounded-lg border p-2.5 text-left transition-colors",
                      active
                        ? "border-primary bg-[var(--sol-soft)]"
                        : "border-border bg-background hover:bg-secondary/70",
                    )}
                  >
                    <span
                      className={cn(
                        "block text-xs font-semibold",
                        active ? "text-[var(--sol-strong)]" : "text-foreground",
                      )}
                    >
                      {pt.label}
                    </span>
                    <span className="mt-0.5 block text-[0.6875rem] leading-snug text-muted-foreground">
                      {pt.hint}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {shouldShowField("name") ? (
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="offer-name" className="text-xs font-semibold text-foreground">
                      Nome do produto *
                    </label>
                    <ProvenanceTag
                      source={draft.fieldProvenance.name?.source}
                      humanLocked={draft.fieldProvenance.name?.humanLocked}
                    />
                  </div>
                  <input
                    id="offer-name"
                    type="text"
                    value={form.name}
                    onChange={(e) => patchForm({ name: e.target.value })}
                    placeholder="Ex.: Fone Bluetooth JBL Tune 520BT Preto"
                    className={inputClass("name")}
                  />
                </div>
              ) : null}

              {shouldShowField("storeId") ? (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="offer-store" className="text-xs font-semibold text-foreground">
                      Origem do produto / Marketplace *
                    </label>
                    <ProvenanceTag source={draft.fieldProvenance.storeId?.source} />
                  </div>
                  <select
                    id="offer-store"
                    value={form.storeId}
                    onChange={(e) => {
                      const nextStoreId = e.target.value;
                      const chosenStore = stores.find((s) => s.id === nextStoreId);
                      const nextPermission =
                        !form.permissionReference.trim() && chosenStore?.permissionReference?.trim()
                          ? chosenStore.permissionReference.trim()
                          : form.permissionReference;
                      patchForm({ storeId: nextStoreId, permissionReference: nextPermission });
                    }}
                    className={inputClass("storeId")}
                  >
                    <option value="">Selecione a loja…</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {!s.active ? "(Inativa)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {shouldShowField("categoryId") ? (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="offer-category"
                      className="text-xs font-semibold text-foreground"
                    >
                      Categoria *
                    </label>
                    <ProvenanceTag source={draft.fieldProvenance.categoryId?.source} />
                  </div>
                  <select
                    id="offer-category"
                    value={form.categoryId}
                    onChange={(e) => patchForm({ categoryId: e.target.value })}
                    className={inputClass("categoryId")}
                  >
                    <option value="">Selecione a categoria…</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label} {!c.active ? "(Inativa)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {!exceptionOnlyMode ? (
                <>
                  <div>
                    <label htmlFor="offer-brand" className="text-xs font-semibold text-foreground">
                      Marca / Produtor
                    </label>
                    <input
                      id="offer-brand"
                      type="text"
                      value={form.brand}
                      onChange={(e) => patchForm({ brand: e.target.value })}
                      placeholder="Ex.: JBL, Apple, Udemy"
                      className={inputClass("brand")}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="offer-variant"
                      className="text-xs font-semibold text-foreground"
                    >
                      Modelo / Variante / Edição
                    </label>
                    <input
                      id="offer-variant"
                      type="text"
                      value={form.variant}
                      onChange={(e) => patchForm({ variant: e.target.value })}
                      placeholder="Ex.: 256 GB · Preto · 110V"
                      className={inputClass("variant")}
                    />
                  </div>
                </>
              ) : null}

              {shouldShowField("slug") ? (
                <div className="sm:col-span-2">
                  <label htmlFor="offer-slug" className="text-xs font-semibold text-foreground">
                    Slug público da oferta *{" "}
                    {draft.publicId ? (
                      <span className="font-normal text-muted-foreground">
                        (bloqueado após publicação para preservar links)
                      </span>
                    ) : null}
                  </label>
                  <input
                    id="offer-slug"
                    type="text"
                    disabled={Boolean(draft.publicId)}
                    value={form.slug}
                    onChange={(e) => patchForm({ slug: e.target.value })}
                    placeholder="fone-bluetooth-jbl-tune-520bt"
                    className={cn(inputClass("slug"), "font-mono text-xs disabled:opacity-60")}
                  />
                </div>
              ) : null}
            </div>
          </section>

          {/* Bloco 2: Preços, modalidade gratuita, validade e condições contextuais */}
          <section className="rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <h3 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
              2. Condições comerciais, validade e cupom
            </h3>

            {isFree ? (
              <div className="mt-3 rounded-lg border border-saving/25 bg-saving/10 p-4">
                <label
                  htmlFor="offer-free-kind"
                  className="block text-xs font-semibold text-foreground"
                >
                  Modalidade gratuita *
                </label>
                <select
                  id="offer-free-kind"
                  value={form.freeOfferKind ?? ""}
                  onChange={(e) =>
                    patchForm({
                      freeOfferKind: (e.target.value || null) as FreeOfferKind | null,
                      priceMode: "free",
                      currentPrice: 0,
                    })
                  }
                  className={inputClass("freeOfferKind")}
                >
                  <option value="">Classifique a oferta gratuita…</option>
                  {FREE_KINDS.map((fk) => (
                    <option key={fk.value} value={fk.value}>
                      {fk.label}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-muted-foreground">
                  Ofertas gratuitas ficam registradas com R$ 0,00 e diferenciam claramente
                  gratuidade definitiva de teste grátis ou freemium.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <label
                      htmlFor="offer-current-price"
                      className="text-xs font-semibold text-foreground"
                    >
                      Preço atual (R$) *
                    </label>
                    <ProvenanceTag source={draft.fieldProvenance.currentPrice?.source} />
                  </div>
                  <input
                    id="offer-current-price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.currentPrice ?? ""}
                    onChange={(e) =>
                      patchForm({
                        currentPrice: e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    placeholder="149.90"
                    className={cn(inputClass("currentPrice"), "tabular-nums font-semibold")}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-1">
                    <label
                      htmlFor="offer-original-price"
                      className="text-xs font-semibold text-foreground"
                    >
                      Preço anterior (opcional)
                    </label>
                    <ProvenanceTag source={draft.fieldProvenance.originalPrice?.source} />
                  </div>
                  <input
                    id="offer-original-price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.originalPrice ?? ""}
                    onChange={(e) =>
                      patchForm({
                        originalPrice: e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    placeholder="Deixe vazio se não comprovado"
                    className={cn(inputClass("originalPrice"), "tabular-nums")}
                  />
                </div>

                <div className="flex flex-col justify-end rounded-lg border border-border bg-background px-3 py-2">
                  <span className="text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">
                    Desconto calculado
                  </span>
                  {discount?.hasValidReferencePrice ? (
                    <span className="mt-0.5 text-sm font-semibold tabular-nums text-saving">
                      -{discount.discountPercentage}% (economia de{" "}
                      {formatCentsBRL(discount.savingsCents)})
                    </span>
                  ) : (
                    <span className="mt-0.5 text-xs font-semibold text-muted-foreground">
                      Sem desconto calculado
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Validade e disponibilidade */}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="offer-expires" className="text-xs font-semibold text-foreground">
                  Validade comercial conhecida (horário de Brasília) *
                </label>
                <input
                  id="offer-expires"
                  type="datetime-local"
                  value={toDatetimeLocalValue(form.expiresAt)}
                  onChange={(e) => patchForm({ expiresAt: fromDatetimeLocalValue(e.target.value) })}
                  className={inputClass("expiresAt")}
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[
                    { label: "+24h", hours: 24 },
                    { label: "+3 dias", hours: 72 },
                    { label: "+7 dias", hours: 168 },
                    ...(defaultOfferExpiryDays && ![1, 3, 7].includes(defaultOfferExpiryDays)
                      ? [
                          {
                            label: `+${defaultOfferExpiryDays} dias (padrão)`,
                            hours: defaultOfferExpiryDays * 24,
                          },
                        ]
                      : []),
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        patchForm({
                          expiresAt: new Date(
                            Date.now() + preset.hours * 60 * 60 * 1000,
                          ).toISOString(),
                        })
                      }
                      className="rounded-lg border border-border bg-secondary/60 px-2 py-0.5 text-[0.7rem] font-semibold text-foreground hover:bg-secondary/70"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col justify-center gap-2.5 rounded-lg border border-border bg-background p-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground">
                  <input
                    type="checkbox"
                    checked={form.available}
                    onChange={(e) => patchForm({ available: e.target.checked })}
                    className="size-4 accent-[var(--sol)]"
                  />
                  Disponível na loja no momento
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => patchForm({ featured: e.target.checked })}
                    className="size-4 accent-[var(--sol)]"
                  />
                  Destacar na vitrine principal
                </label>
              </div>
            </div>

            {/* Campos adaptáveis por tipo de produto */}
            {form.productType === "physical" ? (
              <div className="mt-4 grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="offer-shipping" className="text-xs font-semibold text-foreground">
                    Frete / Entrega
                  </label>
                  <input
                    id="offer-shipping"
                    type="text"
                    value={form.shippingInfo}
                    onChange={(e) => patchForm({ shippingInfo: e.target.value })}
                    placeholder="Ex.: Frete grátis com Prime / Envio Full"
                    className={inputClass("shippingInfo")}
                  />
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground">
                    <input
                      type="checkbox"
                      checked={form.freeShipping}
                      onChange={(e) => patchForm({ freeShipping: e.target.checked })}
                      className="size-4 accent-[var(--sol)]"
                    />
                    Frete grátis confirmado
                  </label>
                </div>
                <div>
                  <label
                    htmlFor="offer-installments"
                    className="text-xs font-semibold text-foreground"
                  >
                    Parcelamento e vendedor
                  </label>
                  <input
                    id="offer-installments"
                    type="text"
                    value={form.installmentsInfo}
                    onChange={(e) => patchForm({ installmentsInfo: e.target.value })}
                    placeholder="Ex.: Até 10x sem juros · Vendido por Loja Oficial"
                    className={inputClass("installmentsInfo")}
                  />
                </div>
              </div>
            ) : null}

            {form.productType === "digital" ? (
              <div className="mt-4 border-t border-border pt-4">
                <label htmlFor="offer-license" className="text-xs font-semibold text-foreground">
                  Condições de acesso / licenciamento digital
                </label>
                <input
                  id="offer-license"
                  type="text"
                  value={form.accessOrLicenseTerms}
                  onChange={(e) => patchForm({ accessOrLicenseTerms: e.target.value })}
                  placeholder="Ex.: Acesso vitalício com certificado / Chave Steam ativável no Brasil"
                  className={inputClass("accessOrLicenseTerms")}
                />
              </div>
            ) : null}

            {form.productType === "subscription" ? (
              <div className="mt-4 grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="offer-cycle" className="text-xs font-semibold text-foreground">
                    Ciclo de cobrança *
                  </label>
                  <input
                    id="offer-cycle"
                    type="text"
                    value={form.subscriptionBillingCycle}
                    onChange={(e) => patchForm({ subscriptionBillingCycle: e.target.value })}
                    placeholder="Ex.: Mensal / Anual com cobrança recorrente"
                    className={inputClass("subscriptionBillingCycle")}
                  />
                </div>
                <div>
                  <label htmlFor="offer-renewal" className="text-xs font-semibold text-foreground">
                    Aviso de renovação / cancelamento
                  </label>
                  <input
                    id="offer-renewal"
                    type="text"
                    value={form.subscriptionRenewalNotice}
                    onChange={(e) => patchForm({ subscriptionRenewalNotice: e.target.value })}
                    placeholder="Ex.: Renovação automática após 12 meses; cancelamento a qualquer momento"
                    className={inputClass("subscriptionRenewalNotice")}
                  />
                </div>
              </div>
            ) : null}

            {/* Cupom associado */}
            <div className="mt-4 rounded-lg border border-border bg-background p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground">
                  <input
                    type="checkbox"
                    checked={form.couponRequired}
                    onChange={(e) => patchForm({ couponRequired: e.target.checked })}
                    className="size-4 accent-[var(--sol)]"
                  />
                  O preço acima depende da aplicação de cupom
                </label>
                <span className="text-[0.6875rem] text-muted-foreground">
                  Informar um código não o marca automaticamente como testado
                </span>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="offer-coupon-code"
                    className="text-xs font-semibold text-foreground"
                  >
                    Código do cupom relacionado
                  </label>
                  <input
                    id="offer-coupon-code"
                    type="text"
                    value={form.couponCodeHint}
                    onChange={(e) => patchForm({ couponCodeHint: e.target.value.toUpperCase() })}
                    placeholder="Ex.: ECONOMIZA20"
                    className={cn(inputClass("couponCodeHint"), "font-mono uppercase")}
                  />
                </div>
                <div>
                  <label
                    htmlFor="offer-coupon-benefit"
                    className="text-xs font-semibold text-foreground"
                  >
                    Benefício / condição do cupom
                  </label>
                  <input
                    id="offer-coupon-benefit"
                    type="text"
                    value={form.couponBenefitDescription}
                    onChange={(e) => patchForm({ couponBenefitDescription: e.target.value })}
                    placeholder="Ex.: R$ 20 OFF em compras acima de R$ 150"
                    className={inputClass("couponBenefitDescription")}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Bloco 3: Links separados por finalidade */}
          <section className="rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <h3 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
              3. Links de origem, destino e afiliação
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Parâmetros de comissão do link de afiliado são preservados integralmente. Ofertas sem
              afiliação também podem ser publicadas.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="offer-destination-url"
                  className="text-xs font-semibold text-foreground"
                >
                  URL original do produto (HTTPS) *
                </label>
                <input
                  id="offer-destination-url"
                  type="url"
                  value={originalUrl}
                  onChange={(e) =>
                    patchForm({
                      destinationUrl: e.target.value,
                      affiliateOriginalUrl: null,
                      sourceUrl:
                        !form.sourceUrl || form.sourceUrl === form.destinationUrl
                          ? e.target.value
                          : form.sourceUrl,
                    })
                  }
                  placeholder="https://www.amazon.com.br/dp/..."
                  className={inputClass("destinationUrl")}
                />
                {suggestedStore && suggestedStore.id !== form.storeId ? (
                  <button
                    type="button"
                    className="mt-2 text-xs font-semibold text-primary underline"
                    onClick={() => patchForm({ storeId: suggestedStore.id })}
                  >
                    Selecionar {suggestedStore.name}
                  </button>
                ) : null}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="offer-source-url" className="text-xs font-semibold text-foreground">
                  URL de origem consultada (HTTPS) *
                </label>
                <input
                  id="offer-source-url"
                  type="url"
                  value={form.sourceUrl}
                  onChange={(e) => patchForm({ sourceUrl: e.target.value })}
                  placeholder="https://..."
                  className={inputClass("sourceUrl")}
                />
              </div>

              <AffiliateOfferFields
                form={form}
                createdAt={draft.publicId ? null : draft.createdAt}
                store={storeMap.get(form.storeId)}
                paused={saveState === "saving"}
                onChange={patchForm}
                onGenerate={applyGeneratedLink}
                onBusy={setAffiliateBusy}
              />

              <div>
                <label
                  htmlFor="offer-affiliate-program"
                  className="text-xs font-semibold text-foreground"
                >
                  Programa / rede de afiliação
                </label>
                <input
                  id="offer-affiliate-program"
                  type="text"
                  value={form.affiliateProgram}
                  onChange={(e) => patchForm({ affiliateProgram: e.target.value })}
                  placeholder="Ex.: Amazon Associados, Awin, Sem afiliação"
                  className={inputClass("affiliateProgram")}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="offer-permission" className="text-xs font-semibold text-foreground">
                  Referência de fonte / permissão editorial (privado) *
                </label>
                <input
                  id="offer-permission"
                  type="text"
                  value={form.permissionReference}
                  onChange={(e) => patchForm({ permissionReference: e.target.value })}
                  placeholder="Ex.: Conferência manual na página oficial / Política de afiliados"
                  className={inputClass("permissionReference")}
                />
                <p className="mt-1 text-[0.6875rem] text-muted-foreground">
                  Obrigatório para confirmar a revisão comercial. Preenchido automaticamente quando
                  a loja possui referência padrão em Configurações.
                </p>
              </div>
            </div>
          </section>

          {/* Bloco 4: Imagens autorizadas */}
          <section className="rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <h3 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
              4. Imagens autorizadas e galeria
            </h3>
            <div className="mt-4">
              <MediaManager
                imageUrl={form.imageUrl}
                imageAlt={form.imageAlt}
                imageRightsConfirmed={form.imageRightsConfirmed}
                gallery={form.gallery}
                onChange={(patch) => patchForm(patch)}
                onUploadFile={onUploadMedia}
              />
            </div>
          </section>

          {/* Bloco 5: Conteúdo editorial e campos secundários recolhíveis */}
          <section className="rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <button
              type="button"
              onClick={() => setSecondaryOpen((v) => !v)}
              className="flex w-full items-center justify-between text-left"
            >
              <div>
                <h3 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
                  5. Descrição, destaques, termos e tags
                </h3>
                <p className="text-xs text-muted-foreground">
                  Informações editoriais e restrições que ajudam a decisão do consumidor
                </p>
              </div>
              {secondaryOpen ? (
                <ChevronUp className="size-4 text-muted-foreground" aria-hidden />
              ) : (
                <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
              )}
            </button>

            {secondaryOpen ? (
              <div className="mt-4 space-y-4 border-t border-border pt-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="offer-description"
                      className="text-xs font-semibold text-foreground"
                    >
                      Descrição editorial objetiva *
                    </label>
                    <ProvenanceTag source={draft.fieldProvenance.description?.source} />
                  </div>
                  <textarea
                    id="offer-description"
                    rows={3}
                    value={form.description}
                    onChange={(e) => patchForm({ description: e.target.value })}
                    placeholder="Resuma os diferenciais objetivos do produto e o contexto real da oferta."
                    className={cn(
                      "mt-1 w-full rounded-lg border bg-card px-3 py-2.5 text-sm text-foreground",
                      blockerFieldSet.has("description") ? "border-destructive/60" : "border-input",
                    )}
                  />
                </div>

                {/* Destaques */}
                <div>
                  <label
                    htmlFor="offer-new-highlight"
                    className="text-xs font-semibold text-foreground"
                  >
                    Destaques rápidos (bullets curtos)
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      id="offer-new-highlight"
                      type="text"
                      value={newHighlight}
                      onChange={(e) => setNewHighlight(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && newHighlight.trim()) {
                          e.preventDefault();
                          patchForm({
                            highlights: [...form.highlights, newHighlight.trim()].slice(0, 10),
                          });
                          setNewHighlight("");
                        }
                      }}
                      placeholder="Ex.: Bateria de até 57 horas com carga rápida"
                      className="h-10 flex-1 rounded-lg border border-input bg-card px-3 text-sm text-foreground"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newHighlight.trim()) return;
                        patchForm({
                          highlights: [...form.highlights, newHighlight.trim()].slice(0, 10),
                        });
                        setNewHighlight("");
                      }}
                      className="inline-flex h-10 items-center gap-1 rounded-lg border border-border bg-secondary px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
                    >
                      <Plus className="size-3.5" aria-hidden />
                      Adicionar
                    </button>
                  </div>
                  {form.highlights.length > 0 ? (
                    <ul className="mt-2 space-y-1.5">
                      {form.highlights.map((h, idx) => (
                        <li
                          key={`${h}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded-lg bg-background px-3 py-1.5 text-xs text-foreground"
                        >
                          <span className="flex items-center gap-1.5">
                            <Check className="size-3.5 text-saving" aria-hidden />
                            {h}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              patchForm({
                                highlights: form.highlights.filter((_, i) => i !== idx),
                              })
                            }
                            aria-label="Remover destaque"
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="offer-tags" className="text-xs font-semibold text-foreground">
                      Tags (separadas por vírgula)
                    </label>
                    <input
                      id="offer-tags"
                      type="text"
                      value={tagsInput}
                      onChange={(e) => {
                        setTagsInput(e.target.value);
                        setDirty(true);
                      }}
                      placeholder="bluetooth, audio, jbl"
                      className={inputClass("tags")}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="offer-terms" className="text-xs font-semibold text-foreground">
                    Termos, restrições e observações ao consumidor
                  </label>
                  <textarea
                    id="offer-terms"
                    rows={2}
                    value={form.terms}
                    onChange={(e) => patchForm({ terms: e.target.value })}
                    placeholder="Ex.: Válido apenas para pagamentos no PIX ou cartão da loja."
                    className="mt-1 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground"
                  />
                </div>
              </div>
            ) : null}
          </section>
        </div>

        {/* Coluna Direita: Prévia Privada + Distribuição */}
        <aside className={cn("space-y-5", mobileTab === "editor" && "hidden lg:block")}>
          <div className="sticky top-20 space-y-5">
            <div className={cn(mobileTab === "distribution" && "hidden lg:block")}>
              <OfferPreviewPanel
                draft={workingDraft}
                storeName={currentStoreName}
                categoryLabel={currentCategoryLabel}
              />
            </div>

            <div className={cn(mobileTab === "preview" && "hidden lg:block")}>
              <DistributionPanel
                payload={form}
                storeName={currentStoreName}
                categoryLabel={currentCategoryLabel}
                status={existingPublicOffer?.status ?? "draft"}
                verifiedAt={draft.lastReview?.verifiedAt ?? existingPublicOffer?.verifiedAt ?? null}
                distributionSettings={distributionSettings}
              />
            </div>
          </div>
        </aside>
      </div>

      {/* Barra de ação persistente no rodapé */}
      <div
        ref={actionToolbarRef}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-4 py-3 shadow-lg backdrop-blur lg:left-64"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            {saveState === "saving" ? (
              <span className="font-semibold text-accent">Salvando alterações…</span>
            ) : dirty ? (
              <span className="font-semibold text-[var(--sol-strong)]">Alterações não salvas</span>
            ) : savedAtLabel ? (
              <span className="font-semibold text-saving">Salvo às {savedAtLabel}</span>
            ) : (
              <span className="text-muted-foreground">Pronto para editar</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saveState === "saving" || affiliateBusy}
              onClick={() => void handleSave(false)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground hover:bg-secondary/70 disabled:opacity-50"
            >
              <Save className="size-3.5" aria-hidden />
              Salvar rascunho
            </button>

            {form.affiliateMode === "automatic" && !form.affiliateUrl ? (
              <button
                type="button"
                disabled={saveState === "saving" || affiliateBusy}
                onClick={() => void handleSave(false, true)}
                className="min-h-9 rounded-lg border border-border bg-card px-4 text-xs font-semibold disabled:opacity-50"
              >
                Salvar rascunho sem gerar link
              </button>
            ) : null}
            {hasNextInQueue && onSaveAndNext ? (
              <button
                type="button"
                disabled={saveState === "saving" || affiliateBusy}
                onClick={() => void handleSave(true)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-secondary px-4 text-xs font-semibold text-foreground hover:bg-secondary/80 disabled:opacity-50"
              >
                Salvar e próximo
                <ArrowRight className="size-3.5" aria-hidden />
              </button>
            ) : null}

            <button
              type="button"
              disabled={saveState === "saving" || affiliateBusy}
              onClick={() => void handleOpenReview()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              <ShieldCheck className="size-4" aria-hidden />
              {readiness.readyToPublish ? "Revisar e publicar" : "Revisar pendências"}
            </button>
          </div>
        </div>
      </div>

      {/* Modais */}
      <ProductReusePicker
        open={reuseOpen}
        onClose={() => setReuseOpen(false)}
        products={canonicalProducts}
        selectedProductId={linkedProductId}
        onSelect={handleReuseProduct}
      />

      <PublishReviewDialog
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        draft={workingDraft}
        existingPublicOffer={existingPublicOffer}
        readiness={readiness}
        operator={operator}
        storeName={currentStoreName}
        categoryLabel={currentCategoryLabel}
        busyAction={reviewBusy}
        errorMessage={reviewError}
        onConfirmReview={async (input) => {
          setReviewBusy("review");
          setReviewError(null);
          try {
            const res = await onConfirmReview(input);
            if (!res.ok) setReviewError(res.message);
          } catch {
            setReviewError("Não foi possível confirmar a conferência. Tente novamente.");
          } finally {
            setReviewBusy(null);
          }
        }}
        onPublish={async () => {
          setReviewBusy("publish");
          setReviewError(null);
          try {
            const res = await onPublish();
            if (!res.ok) {
              setReviewError(res.message);
            } else {
              setReviewOpen(false);
              setFeedbackBanner({
                kind: "ok",
                message: "Oferta publicada com sucesso e registrada na trilha de auditoria.",
              });
            }
          } catch {
            setReviewError(
              "Não foi possível confirmar a publicação. Confira a situação da oferta antes de tentar novamente.",
            );
          } finally {
            setReviewBusy(null);
          }
        }}
      />
    </fieldset>
  );
}
