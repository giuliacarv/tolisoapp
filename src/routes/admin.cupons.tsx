/**
 * CUPONS EDITORIAIS — CENTRAL INTELIGENTE DE OPERAÇÕES (SOLARIS)
 * ---------------------------------------------------------------------------
 * Gestão de códigos promocionais e benefícios automáticos com registro explícito
 * de conferência humana (nunca declara teste não realizado).
 */

import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  PauseCircle,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  X,
} from "lucide-react";

import { useAdminOutlet } from "@/components/admin/admin-context";
import { AdminShell } from "@/components/admin/admin-shell";
import { ADMIN_COUPON_FIELD_LIMITS } from "@/domain/admin/coupons";
import type { AdminCouponRecord } from "@/domain/admin/types";
import { cn } from "@/lib/utils";
import { saveAdminCoupon } from "@/services/admin-service";

export const Route = createFileRoute("/admin/cupons")({
  component: AdminCuponsRoute,
});

type CouponFilterTab = "all" | "published" | "draft" | "paused_expired";
type DiscountType = AdminCouponRecord["discountType"];

interface CouponFormState {
  requestId?: string;
  expectedVersion?: number;
  expectedPublicVersion?: number;
  permissionReference: string;
  id?: string;
  storeId: string;
  title: string;
  description: string;
  isAutomaticOffer: boolean;
  code: string;
  discountType: DiscountType;
  discountValue: string;
  minimumPurchase: string;
  expiresAtLocal: string;
  sourceUrl: string;
  destinationUrl: string;
  terms: string;
  markValidatedNow: boolean;
  existingStatus?: AdminCouponRecord["status"];
}

function toDatetimeLocalValue(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  const date = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function addDaysToLocalInput(days: number): string {
  const target = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  target.setHours(23, 59, 0, 0);
  return toDatetimeLocalValue(target.toISOString());
}

function localInputToIso(value: string): string {
  if (!value.trim()) return "";
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return value;
  return new Date(ms).toISOString();
}

function isCouponExpired(coupon: AdminCouponRecord): boolean {
  const ms = Date.parse(coupon.expiresAt);
  return !Number.isFinite(ms) || ms <= Date.now();
}

function formatDiscountLabel(coupon: AdminCouponRecord): string {
  if (coupon.discountType === "percentage") {
    return `${coupon.discountValue}% OFF`;
  }
  if (coupon.discountType === "fixed") {
    return `${coupon.discountValue.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    })} OFF`;
  }
  if (coupon.discountType === "shipping") {
    return "Frete grátis";
  }
  return "Benefício especial";
}

function maskCode(code: string): string {
  const trimmed = code.trim();
  if (trimmed.length <= 4) return "••••";
  return `${trimmed.slice(0, 2)}${"•".repeat(Math.max(2, trimmed.length - 4))}${trimmed.slice(-2)}`;
}

function focusInvalidCouponField(field: string): void {
  const fieldIds: Record<string, string> = {
    storeId: "coupon-store",
    title: "coupon-title",
    code: "coupon-code",
    discountValue: "coupon-discount-value",
    minimumPurchase: "coupon-min-purchase",
    expiresAt: "coupon-expires",
    sourceUrl: "coupon-source-url",
    destinationUrl: "coupon-destination-url",
  };
  const fieldId = fieldIds[field];
  if (fieldId) document.getElementById(fieldId)?.focus();
}

function makeEmptyForm(defaultStoreId: string): CouponFormState {
  return {
    storeId: defaultStoreId,
    permissionReference: "",
    title: "",
    description: "",
    isAutomaticOffer: false,
    code: "",
    discountType: "percentage",
    discountValue: "",
    minimumPurchase: "",
    expiresAtLocal: "",
    sourceUrl: "",
    destinationUrl: "",
    terms: "",
    markValidatedNow: false,
  };
}

function formFromCoupon(coupon: AdminCouponRecord): CouponFormState {
  return {
    id: coupon.id,
    expectedVersion: coupon.publicVersion,
    permissionReference: coupon.permissionReference ?? "",
    storeId: coupon.storeId,
    title: coupon.title,
    description: coupon.description,
    isAutomaticOffer: coupon.isAutomaticOffer,
    code: coupon.code,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue > 0 ? String(coupon.discountValue) : "",
    minimumPurchase: coupon.minimumPurchase !== null ? String(coupon.minimumPurchase) : "",
    expiresAtLocal: toDatetimeLocalValue(coupon.expiresAt),
    sourceUrl: coupon.sourceUrl,
    destinationUrl: coupon.destinationUrl,
    terms: coupon.terms,
    markValidatedNow: false,
    existingStatus: coupon.status,
  };
}

function AdminCuponsRoute() {
  const { snapshot, refresh, onSwitchLocalPersona, switchingPersona } = useAdminOutlet();
  const defaultStoreId = snapshot.stores[0]?.id ?? "";

  const [activeTab, setActiveTab] = useState<CouponFilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<CouponFormState>(() => makeEmptyForm(defaultStoreId));
  const [savingIntent, setSavingIntent] = useState<"draft" | "published" | "paused" | null>(null);
  const [invalidField, setInvalidField] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<{
    readonly kind: "error" | "success";
    readonly message: string;
  } | null>(null);

  const storeNames = useMemo(
    () => new Map(snapshot.stores.map((s) => [s.id, s.name])),
    [snapshot.stores],
  );

  const tabCounts = useMemo(() => {
    let published = 0;
    let draft = 0;
    let pausedExpired = 0;
    for (const coupon of snapshot.coupons) {
      if (coupon.status === "draft") {
        draft += 1;
      } else if (
        coupon.status === "paused" ||
        coupon.status === "archived" ||
        isCouponExpired(coupon)
      ) {
        pausedExpired += 1;
      } else if (coupon.status === "published") {
        published += 1;
      }
    }
    return {
      all: snapshot.coupons.length,
      published,
      draft,
      paused_expired: pausedExpired,
    };
  }, [snapshot.coupons]);

  const filteredCoupons = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return snapshot.coupons.filter((coupon) => {
      if (activeTab === "published") {
        if (coupon.status !== "published" || isCouponExpired(coupon)) return false;
      } else if (activeTab === "draft") {
        if (coupon.status !== "draft") return false;
      } else if (activeTab === "paused_expired") {
        const isPausedOrExpired =
          coupon.status === "paused" ||
          coupon.status === "archived" ||
          (coupon.status === "published" && isCouponExpired(coupon));
        if (!isPausedOrExpired) return false;
      }

      if (!needle) return true;
      const storeName = storeNames.get(coupon.storeId) ?? "";
      return [coupon.title, coupon.code, coupon.description, storeName]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [snapshot.coupons, activeTab, searchQuery, storeNames]);

  function openNewCouponForm() {
    setFeedback(null);
    setInvalidField(null);
    setForm({ ...makeEmptyForm(defaultStoreId), requestId: globalThis.crypto.randomUUID() });
    setFormOpen(true);
  }

  function openEditCouponForm(coupon: AdminCouponRecord) {
    setFeedback(null);
    setInvalidField(null);
    setForm({
      ...formFromCoupon(snapshot.couponDrafts.find((draft) => draft.id === coupon.id) ?? coupon),
      expectedPublicVersion: coupon.publicVersion,
    });
    setFormOpen(true);
  }

  async function handleSaveCoupon(targetStatus: "draft" | "published" | "paused") {
    setFeedback(null);
    setInvalidField(null);

    if (!form.storeId) {
      setInvalidField("storeId");
      setFeedback({ kind: "error", message: "Selecione a loja do cupom." });
      focusInvalidCouponField("storeId");
      return;
    }
    if (!form.title.trim()) {
      setInvalidField("title");
      setFeedback({ kind: "error", message: "Informe um título editorial claro para o cupom." });
      focusInvalidCouponField("title");
      return;
    }
    if (!form.isAutomaticOffer && !form.code.trim()) {
      setInvalidField("code");
      setFeedback({
        kind: "error",
        message: "Informe o código promocional ou marque como benefício automático sem código.",
      });
      focusInvalidCouponField("code");
      return;
    }

    const needsNumericValue = form.discountType === "percentage" || form.discountType === "fixed";
    const parsedDiscount = needsNumericValue ? Number(form.discountValue.replace(",", ".")) : 0;
    if (needsNumericValue && (!Number.isFinite(parsedDiscount) || parsedDiscount <= 0)) {
      setInvalidField("discountValue");
      setFeedback({
        kind: "error",
        message: "Informe um valor de desconto maior que zero.",
      });
      focusInvalidCouponField("discountValue");
      return;
    }
    if (form.discountType === "percentage" && parsedDiscount > 100) {
      setInvalidField("discountValue");
      setFeedback({
        kind: "error",
        message: "O desconto percentual não pode ultrapassar 100%.",
      });
      focusInvalidCouponField("discountValue");
      return;
    }

    const parsedMinPurchase =
      form.minimumPurchase.trim() === "" ? null : Number(form.minimumPurchase.replace(",", "."));
    if (
      parsedMinPurchase !== null &&
      (!Number.isFinite(parsedMinPurchase) || parsedMinPurchase < 0)
    ) {
      setInvalidField("minimumPurchase");
      setFeedback({
        kind: "error",
        message: "Informe um pedido mínimo válido (ou deixe vazio).",
      });
      focusInvalidCouponField("minimumPurchase");
      return;
    }

    const expiresAtIso = localInputToIso(form.expiresAtLocal);
    if (targetStatus === "published") {
      if (!snapshot.operator.canPublish) {
        setFeedback({
          kind: "error",
          message: "Somente o perfil Gestor (Owner) pode publicar cupons na vitrine.",
        });
        return;
      }
      const expMs = Date.parse(expiresAtIso);
      if (!Number.isFinite(expMs) || expMs <= Date.now()) {
        setInvalidField("expiresAt");
        setFeedback({
          kind: "error",
          message: "Para publicar um cupom, informe uma data de validade futura.",
        });
        focusInvalidCouponField("expiresAt");
        return;
      }
      if (!form.sourceUrl.trim().startsWith("https://")) {
        setInvalidField("sourceUrl");
        setFeedback({
          kind: "error",
          message: "Informe a URL de origem em HTTPS antes de publicar.",
        });
        focusInvalidCouponField("sourceUrl");
        return;
      }
      if (!form.destinationUrl.trim().startsWith("https://")) {
        setInvalidField("destinationUrl");
        setFeedback({
          kind: "error",
          message: "Informe a URL de destino em HTTPS antes de publicar.",
        });
        focusInvalidCouponField("destinationUrl");
        return;
      }
    }

    setSavingIntent(targetStatus);
    try {
      const result = await saveAdminCoupon({
        data: {
          id: form.id,
          requestId: form.requestId,
          storeId: form.storeId,
          title: form.title.trim(),
          description: form.description.trim(),
          code: form.isAutomaticOffer ? "" : form.code.trim().toUpperCase(),
          isAutomaticOffer: form.isAutomaticOffer,
          discountType: form.discountType,
          discountValue: needsNumericValue ? parsedDiscount : 0,
          minimumPurchase: parsedMinPurchase,
          expiresAt: expiresAtIso,
          terms: form.terms.trim(),
          destinationUrl: form.destinationUrl.trim(),
          sourceUrl: form.sourceUrl.trim(),
          expectedVersion: form.expectedVersion,
          expectedPublicVersion: form.expectedPublicVersion,
          permissionReference: form.permissionReference,
          status: targetStatus,
          markValidatedNow: form.markValidatedNow,
        },
      });

      if (result.kind !== "ok") {
        setFeedback({ kind: "error", message: result.message });
        return;
      }

      await refresh(targetStatus === "published" || targetStatus === "paused");
      setFormOpen(false);
      setFeedback({
        kind: "success",
        message:
          targetStatus === "published"
            ? `Cupom "${result.data.title}" publicado com sucesso.${form.markValidatedNow ? " Conferência manual registrada." : ""}`
            : targetStatus === "paused"
              ? `Cupom "${result.data.title}" pausado e removido da vitrine pública.`
              : `Rascunho "${result.data.title}" salvo com sucesso.`,
      });
    } catch (error) {
      setFeedback({
        kind: "error",
        message: error instanceof Error ? error.message : "Não foi possível salvar o cupom.",
      });
    } finally {
      setSavingIntent(null);
    }
  }

  const tabs: { readonly id: CouponFilterTab; readonly label: string }[] = [
    { id: "all", label: "Todos" },
    { id: "published", label: "Publicados" },
    { id: "draft", label: "Rascunhos" },
    { id: "paused_expired", label: "Pausados/Expirados" },
  ];

  const hideDiscountValue = form.discountType === "shipping" || form.discountType === "special";

  return (
    <AdminShell
      operator={snapshot.operator}
      metrics={snapshot.metrics}
      onSwitchLocalPersona={onSwitchLocalPersona}
      switchingPersona={switchingPersona}
      title="Cupons editoriais"
      subtitle="Gerencie códigos promocionais e benefícios automáticos sem declarar testes não realizados."
      actions={
        <button
          type="button"
          onClick={openNewCouponForm}
          className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-95"
        >
          <Plus className="size-4" strokeWidth={2.5} aria-hidden />
          Novo cupom
        </button>
      }
    >
      <div className="space-y-6">
        {feedback ? (
          <div
            id="coupon-feedback"
            role={feedback.kind === "error" ? "alert" : "status"}
            className={cn(
              "flex items-start justify-between gap-3 rounded-xl border p-4 text-sm",
              feedback.kind === "error"
                ? "border-destructive/30 bg-destructive/10 text-destructive"
                : "border-saving/30 bg-saving/10 text-saving",
            )}
          >
            <div className="flex items-start gap-2.5">
              {feedback.kind === "error" ? (
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              ) : (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
              )}
              <p className="font-medium">{feedback.message}</p>
            </div>
            <button
              type="button"
              aria-label="Dispensar aviso"
              onClick={() => setFeedback(null)}
              className="rounded-lg p-1 opacity-75 hover:opacity-100"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ) : null}

        {/* Formulário inline expansível de criação/edição */}
        {formOpen ? (
          <section
            aria-label={form.id ? "Editar cupom editorial" : "Criar novo cupom editorial"}
            className="rounded-xl border border-primary/35 bg-card p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  {form.id ? "Editar cupom editorial" : "Novo cupom editorial"}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Preencha as condições reais da promoção. Dados preenchidos permanecem intactos
                  caso ocorra erro de validação.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border px-3 text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden />
                Fechar
              </button>
            </div>

            <label className="mt-4 block text-xs font-semibold">
              Permissão de uso da fonte (privado)
              <input
                value={form.permissionReference}
                onChange={(event) => setForm({ ...form, permissionReference: event.target.value })}
                maxLength={ADMIN_COUPON_FIELD_LIMITS.permissionReference}
                className="mt-1 w-full rounded-lg border border-input bg-background p-3"
                placeholder="Referência que autoriza divulgar o código e as condições"
              />
            </label>
            {form.existingStatus === "published" ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Salvar rascunho preserva o cupom publicado. Uma nova publicação exige conferir
                novamente as condições.
              </p>
            ) : null}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSaveCoupon("draft");
              }}
              noValidate
              className="mt-5 space-y-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="coupon-store"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Loja *
                  </label>
                  <select
                    id="coupon-store"
                    value={form.storeId}
                    onChange={(e) => setForm((prev) => ({ ...prev, storeId: e.target.value }))}
                    aria-invalid={invalidField === "storeId"}
                    aria-describedby={invalidField === "storeId" ? "coupon-feedback" : undefined}
                    className={cn(
                      "mt-1.5 min-h-11 sm:min-h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                      invalidField === "storeId" ? "border-destructive" : "border-input",
                    )}
                  >
                    <option value="">Selecione uma loja…</option>
                    {snapshot.stores.map((store) => (
                      <option key={store.id} value={store.id}>
                        {store.name}
                        {!store.active ? " (inativa)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="coupon-title"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Título do cupom *
                  </label>
                  <input
                    id="coupon-title"
                    type="text"
                    maxLength={ADMIN_COUPON_FIELD_LIMITS.title}
                    value={form.title}
                    onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                    aria-invalid={invalidField === "title"}
                    aria-describedby={invalidField === "title" ? "coupon-feedback" : undefined}
                    placeholder="Ex.: 15% OFF em eletroportáteis selecionados"
                    className={cn(
                      "mt-1.5 min-h-11 sm:min-h-10 w-full rounded-lg border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                      invalidField === "title" ? "border-destructive" : "border-input",
                    )}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="coupon-description"
                  className="block text-xs font-semibold text-foreground"
                >
                  Descrição editorial
                </label>
                <textarea
                  id="coupon-description"
                  rows={2}
                  maxLength={ADMIN_COUPON_FIELD_LIMITS.description}
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Explique onde aplicar, quais categorias participam ou limites por CPF."
                  className="mt-1.5 w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                />
              </div>

              {/* Modo: Cupom com código vs Benefício automático */}
              <div className="rounded-lg border border-border bg-secondary/35 p-4">
                <span className="block text-xs font-semibold text-foreground">
                  Forma de ativação
                </span>
                <div
                  className="mt-2.5 flex flex-wrap gap-2"
                  role="radiogroup"
                  aria-label="Forma de ativação do cupom"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!form.isAutomaticOffer}
                    onClick={() => setForm((prev) => ({ ...prev, isAutomaticOffer: false }))}
                    className={cn(
                      "inline-flex min-h-9 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors",
                      !form.isAutomaticOffer
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-foreground hover:bg-secondary/70",
                    )}
                  >
                    <Ticket className="size-3.5" aria-hidden />
                    Cupom com código
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={form.isAutomaticOffer}
                    onClick={() =>
                      setForm((prev) => ({ ...prev, isAutomaticOffer: true, code: "" }))
                    }
                    className={cn(
                      "inline-flex min-h-9 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors",
                      form.isAutomaticOffer
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-foreground hover:bg-secondary/70",
                    )}
                  >
                    <Sparkles className="size-3.5" aria-hidden />
                    Benefício automático sem código
                  </button>
                </div>

                {!form.isAutomaticOffer ? (
                  <div className="mt-3 max-w-sm">
                    <label
                      htmlFor="coupon-code"
                      className="block text-xs font-semibold text-foreground"
                    >
                      Código promocional *
                    </label>
                    <input
                      id="coupon-code"
                      type="text"
                      maxLength={ADMIN_COUPON_FIELD_LIMITS.code}
                      value={form.code}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          code: e.target.value.toUpperCase().replace(/\s+/g, ""),
                        }))
                      }
                      aria-invalid={invalidField === "code"}
                      aria-describedby={invalidField === "code" ? "coupon-feedback" : undefined}
                      placeholder="EX: ECONOMIZA15"
                      className={cn(
                        "mt-1.5 min-h-11 sm:min-h-10 w-full rounded-lg border bg-background px-3.5 font-mono text-sm font-semibold uppercase tracking-wider text-foreground placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                        invalidField === "code" ? "border-destructive" : "border-input",
                      )}
                    />
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-muted-foreground">
                    O desconto é aplicado automaticamente no link/carrinho da loja, sem exigir
                    digitação de código.
                  </p>
                )}
              </div>

              {/* Tipo, valor, pedido mínimo e validade */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor="coupon-discount-type"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Tipo de desconto
                  </label>
                  <select
                    id="coupon-discount-type"
                    value={form.discountType}
                    onChange={(e) => {
                      const nextType = e.target.value as DiscountType;
                      setForm((prev) => ({
                        ...prev,
                        discountType: nextType,
                        discountValue:
                          nextType === "shipping" || nextType === "special"
                            ? ""
                            : prev.discountValue,
                      }));
                    }}
                    className="mt-1.5 min-h-11 sm:min-h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    <option value="percentage">Percentual (%)</option>
                    <option value="fixed">Valor fixo (R$)</option>
                    <option value="shipping">Frete grátis</option>
                    <option value="special">Benefício especial</option>
                  </select>
                </div>

                {!hideDiscountValue ? (
                  <div>
                    <label
                      htmlFor="coupon-discount-value"
                      className="block text-xs font-semibold text-foreground"
                    >
                      {form.discountType === "percentage"
                        ? "Percentual (%) *"
                        : "Valor do desconto (R$) *"}
                    </label>
                    <input
                      id="coupon-discount-value"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      value={form.discountValue}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, discountValue: e.target.value }))
                      }
                      aria-invalid={invalidField === "discountValue"}
                      aria-describedby={
                        invalidField === "discountValue" ? "coupon-feedback" : undefined
                      }
                      placeholder={form.discountType === "percentage" ? "15" : "50"}
                      className={cn(
                        "mt-1.5 min-h-11 sm:min-h-10 w-full rounded-lg border bg-background px-3.5 text-sm tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                        invalidField === "discountValue" ? "border-destructive" : "border-input",
                      )}
                    />
                  </div>
                ) : null}

                <div>
                  <label
                    htmlFor="coupon-min-purchase"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Pedido mínimo (R$)
                  </label>
                  <input
                    id="coupon-min-purchase"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    value={form.minimumPurchase}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, minimumPurchase: e.target.value }))
                    }
                    aria-invalid={invalidField === "minimumPurchase"}
                    aria-describedby={
                      invalidField === "minimumPurchase" ? "coupon-feedback" : undefined
                    }
                    placeholder="Opcional"
                    className={cn(
                      "mt-1.5 min-h-11 sm:min-h-10 w-full rounded-lg border bg-background px-3.5 text-sm tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                      invalidField === "minimumPurchase" ? "border-destructive" : "border-input",
                    )}
                  />
                </div>

                <div className={hideDiscountValue ? "sm:col-span-2" : ""}>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="coupon-expires"
                      className="block text-xs font-semibold text-foreground"
                    >
                      Validade
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, expiresAtLocal: addDaysToLocalInput(3) }))
                        }
                        className="rounded-md bg-secondary px-2 py-0.5 text-[0.7rem] font-semibold text-foreground hover:bg-primary hover:text-primary-foreground"
                      >
                        +3d
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, expiresAtLocal: addDaysToLocalInput(7) }))
                        }
                        className="rounded-md bg-secondary px-2 py-0.5 text-[0.7rem] font-semibold text-foreground hover:bg-primary hover:text-primary-foreground"
                      >
                        +7d
                      </button>
                    </div>
                  </div>
                  <input
                    id="coupon-expires"
                    type="datetime-local"
                    value={form.expiresAtLocal}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, expiresAtLocal: e.target.value }))
                    }
                    aria-invalid={invalidField === "expiresAt"}
                    aria-describedby={invalidField === "expiresAt" ? "coupon-feedback" : undefined}
                    className={cn(
                      "mt-1.5 min-h-11 sm:min-h-10 w-full rounded-lg border bg-background px-3 text-sm tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                      invalidField === "expiresAt" ? "border-destructive" : "border-input",
                    )}
                  />
                </div>
              </div>

              {/* URLs */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="coupon-source-url"
                    className="block text-xs font-semibold text-foreground"
                  >
                    URL de origem (comprovação HTTPS)
                  </label>
                  <input
                    id="coupon-source-url"
                    type="url"
                    maxLength={ADMIN_COUPON_FIELD_LIMITS.sourceUrl}
                    value={form.sourceUrl}
                    onChange={(e) => setForm((prev) => ({ ...prev, sourceUrl: e.target.value }))}
                    aria-invalid={invalidField === "sourceUrl"}
                    aria-describedby={invalidField === "sourceUrl" ? "coupon-feedback" : undefined}
                    placeholder="https://loja.com.br/promocao"
                    className={cn(
                      "mt-1.5 min-h-11 sm:min-h-10 w-full rounded-lg border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                      invalidField === "sourceUrl" ? "border-destructive" : "border-input",
                    )}
                  />
                </div>
                <div>
                  <label
                    htmlFor="coupon-destination-url"
                    className="block text-xs font-semibold text-foreground"
                  >
                    URL de destino (onde o cliente aplica)
                  </label>
                  <input
                    id="coupon-destination-url"
                    type="url"
                    maxLength={ADMIN_COUPON_FIELD_LIMITS.destinationUrl}
                    value={form.destinationUrl}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, destinationUrl: e.target.value }))
                    }
                    aria-invalid={invalidField === "destinationUrl"}
                    aria-describedby={
                      invalidField === "destinationUrl" ? "coupon-feedback" : undefined
                    }
                    placeholder="https://loja.com.br/produtos-participantes"
                    className={cn(
                      "mt-1.5 min-h-11 sm:min-h-10 w-full rounded-lg border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                      invalidField === "destinationUrl" ? "border-destructive" : "border-input",
                    )}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="coupon-terms"
                  className="block text-xs font-semibold text-foreground"
                >
                  Termos e restrições
                </label>
                <textarea
                  id="coupon-terms"
                  rows={2}
                  maxLength={ADMIN_COUPON_FIELD_LIMITS.terms}
                  value={form.terms}
                  onChange={(e) => setForm((prev) => ({ ...prev, terms: e.target.value }))}
                  placeholder="Ex.: Válido apenas no app, não cumulativo, limitado a 1 uso por conta."
                  className="mt-1.5 w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                />
              </div>

              {/* Confirmação explícita de conferência humana */}
              <div className="rounded-lg border border-border bg-[var(--sol-soft)]/50 p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={form.markValidatedNow}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, markValidatedNow: e.target.checked }))
                    }
                    className="mt-0.5 size-4 rounded border-input accent-primary"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-foreground">
                      Confirmo que conferi manualmente este cupom agora
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      Salvar um código não o marca como testado automaticamente. Marque somente após
                      verificar na loja.
                    </span>
                  </span>
                </label>
              </div>

              {/* Ações */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                {!snapshot.operator.canPublish ? (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Lock className="size-3.5 shrink-0" aria-hidden />
                    Publicação exclusiva do perfil Gestor (Owner). Você pode salvar e conferir
                    rascunhos normalmente.
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Publicar exige URLs HTTPS válidas e validade futura.
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingIntent !== null}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground hover:bg-secondary/70 disabled:opacity-60"
                  >
                    {savingIntent === "draft" ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden />
                    ) : null}
                    Salvar rascunho
                  </button>

                  {form.id &&
                  form.existingStatus === "published" &&
                  snapshot.operator.canPublish ? (
                    <button
                      type="button"
                      disabled={savingIntent !== null}
                      onClick={() => void handleSaveCoupon("paused")}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-secondary px-4 text-xs font-semibold text-foreground hover:border-destructive/50 disabled:opacity-60"
                    >
                      {savingIntent === "paused" ? (
                        <Loader2 className="size-3.5 animate-spin" aria-hidden />
                      ) : (
                        <PauseCircle className="size-3.5" aria-hidden />
                      )}
                      Pausar cupom
                    </button>
                  ) : null}

                  <button
                    type="button"
                    disabled={savingIntent !== null || !snapshot.operator.canPublish}
                    onClick={() => void handleSaveCoupon("published")}
                    title={
                      snapshot.operator.canPublish
                        ? undefined
                        : "Apenas o Gestor (Owner) pode publicar cupons"
                    }
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {savingIntent === "published" ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden />
                    ) : (
                      <ShieldCheck className="size-3.5" aria-hidden />
                    )}
                    Publicar cupom
                  </button>
                </div>
              </div>
            </form>
          </section>
        ) : null}

        {/* Filtros e busca */}
        <section className="rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Filtrar cupons por situação"
              className="flex flex-wrap gap-1.5"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-foreground hover:bg-secondary/80",
                    )}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[0.6875rem] tabular-nums",
                        active
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-card text-muted-foreground",
                      )}
                    >
                      {tabCounts[tab.id]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Buscar cupons por título, código ou loja"
                placeholder="Buscar título, código ou loja…"
                className="min-h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </div>
          </div>
        </section>

        {/* Lista de cupons */}
        {filteredCoupons.length === 0 ? (
          <section className="rounded-xl border border-border bg-card p-8 text-center shadow-sm">
            <div className="mx-auto grid size-12 place-items-center rounded-xl bg-[var(--sol-soft)] text-[var(--sol-strong)]">
              <Ticket className="size-6" aria-hidden />
            </div>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              Nenhum cupom nesta visualização
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
              {snapshot.coupons.length === 0
                ? "Cadastre cupons com código ou benefícios automáticos verificados para publicar na vitrine."
                : "Ajuste a aba de filtro ou a busca para localizar outros cupons cadastrados."}
            </p>
            {snapshot.coupons.length === 0 ? (
              <button
                type="button"
                onClick={openNewCouponForm}
                className="mt-5 inline-flex min-h-9 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground"
              >
                <Plus className="size-4" aria-hidden />
                Cadastrar primeiro cupom
              </button>
            ) : null}
          </section>
        ) : (
          <div className="space-y-3">
            {filteredCoupons.map((coupon) => {
              const expired = isCouponExpired(coupon);
              const storeName = storeNames.get(coupon.storeId) ?? coupon.storeId;
              const isRevealed = Boolean(revealedIds[coupon.id]);
              const expiresDate = Date.parse(coupon.expiresAt);
              const validatedDate = coupon.validatedAt
                ? Date.parse(coupon.validatedAt)
                : Number.NaN;

              return (
                <article
                  key={coupon.id}
                  className="rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:border-primary/35"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-foreground">
                          {storeName}
                        </span>
                        <span className="rounded-full bg-[var(--sol-soft)] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[var(--sol-strong)]">
                          {formatDiscountLabel(coupon)}
                        </span>
                        {coupon.minimumPurchase !== null && coupon.minimumPurchase > 0 ? (
                          <span className="text-xs tabular-nums text-muted-foreground">
                            Mín.{" "}
                            {coupon.minimumPurchase.toLocaleString("pt-BR", {
                              style: "currency",
                              currency: "BRL",
                            })}
                          </span>
                        ) : null}

                        {/* Status badge */}
                        {coupon.status === "published" && !expired ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-saving/12 px-2.5 py-0.5 text-xs font-semibold text-saving">
                            <CheckCircle2 className="size-3.5" aria-hidden />
                            Publicado
                          </span>
                        ) : coupon.status === "published" && expired ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-destructive/12 px-2.5 py-0.5 text-xs font-semibold text-destructive">
                            <Clock className="size-3.5" aria-hidden />
                            Expirado
                          </span>
                        ) : coupon.status === "draft" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-foreground">
                            Rascunho
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                            <PauseCircle className="size-3.5" aria-hidden />
                            {coupon.status === "archived" ? "Arquivado" : "Pausado"}
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="text-base font-semibold text-foreground">{coupon.title}</h3>
                        {coupon.description ? (
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                            {coupon.description}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <ShieldCheck
                            className={cn(
                              "size-3.5",
                              Number.isFinite(validatedDate)
                                ? "text-saving"
                                : "text-muted-foreground",
                            )}
                            aria-hidden
                          />
                          {Number.isFinite(validatedDate) ? (
                            <span className="tabular-nums">
                              Conferido em{" "}
                              <strong className="text-foreground">
                                {new Date(validatedDate).toLocaleString("pt-BR")}
                              </strong>
                            </span>
                          ) : (
                            <span className="font-semibold text-[var(--sol-strong)]">
                              Nunca conferido
                            </span>
                          )}
                        </span>

                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Clock className="size-3.5" aria-hidden />
                          {Number.isFinite(expiresDate) ? (
                            <span className={expired ? "font-semibold text-destructive" : ""}>
                              Validade: {new Date(expiresDate).toLocaleString("pt-BR")}
                            </span>
                          ) : (
                            <span>Validade não definida</span>
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Código + ação editar */}
                    <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-3 lg:border-t-0 lg:pt-0">
                      {coupon.isAutomaticOffer ? (
                        <span className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-secondary/60 px-3 text-xs font-semibold text-foreground">
                          <Sparkles className="size-3.5 text-[var(--sol-strong)]" aria-hidden />
                          Automático
                        </span>
                      ) : (
                        <div className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-dashed border-primary/50 bg-[var(--sol-soft)]/50 px-3">
                          <code className="font-mono text-xs font-semibold tracking-wider text-foreground">
                            {isRevealed ? coupon.code || "—" : maskCode(coupon.code || "")}
                          </code>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedIds((prev) => ({
                                ...prev,
                                [coupon.id]: !prev[coupon.id],
                              }))
                            }
                            aria-label={
                              isRevealed
                                ? `Ocultar código de ${coupon.title}`
                                : `Revelar código de ${coupon.title}`
                            }
                            className="rounded-md p-1 text-muted-foreground hover:text-foreground"
                          >
                            {isRevealed ? (
                              <EyeOff className="size-3.5" aria-hidden />
                            ) : (
                              <Eye className="size-3.5" aria-hidden />
                            )}
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditCouponForm(coupon)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary/70"
                      >
                        <Edit3 className="size-3.5" aria-hidden />
                        Editar
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
