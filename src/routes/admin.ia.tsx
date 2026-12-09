/**
 * CONEXÕES DE MODELOS DE LINGUAGEM — CENTRAL DE OPERAÇÕES
 * Permite consultar o estado, inserir/alterar chaves de API (armazenadas com
 * criptografia no servidor), escolher o provedor ativo e testar conexões.
 */

import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Power,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";

import { useAdminOutlet } from "@/components/admin/admin-context";
import { AdminShell } from "@/components/admin/admin-shell";
import { cn } from "@/lib/utils";
import {
  clearAiProviderConfig,
  saveAiGlobalSettings,
  saveAiProviderConfig,
  testAiConnection,
} from "@/services/admin-service";
import type {
  AiProviderCatalogEntry,
  AiProviderHealthRecord,
  AiProviderId,
} from "@/services/extraction/ai-enrichment.server";

export const Route = createFileRoute("/admin/ia")({
  component: AdminAiIntegrationsRoute,
});

function providerName(id: string): string {
  const names: Record<string, string> = {
    gemini: "Google Gemini",
    groq: "Groq",
    openrouter: "OpenRouter",
    cerebras: "Cerebras",
    mistral: "Mistral",
    ollama: "Ollama / LM Studio",
    custom: "Endpoint compatível com OpenAI",
    openai: "OpenAI",
  };
  return names[id] ?? id;
}

function isUrlBasedProvider(id: AiProviderId): boolean {
  return id === "ollama" || id === "custom";
}

function providerTier(
  tier: string,
  pricingConfigured: boolean,
): {
  readonly label: string;
  readonly className: string;
} {
  if (tier === "local") {
    return { label: "Local", className: "bg-accent/12 text-accent" };
  }
  if (tier === "paid" && !pricingConfigured) {
    return { label: "Tarifa pendente", className: "bg-amber/20 text-foreground" };
  }
  if (tier === "paid") {
    return { label: "Pago", className: "bg-secondary text-foreground" };
  }
  return { label: "Faixa gratuita disponível", className: "bg-saving/12 text-foreground" };
}

function formatCheckedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "agora";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function healthSourceLabel(source: AiProviderHealthRecord["source"]): string {
  return source === "app_enrichment" ? "enriquecimento no app" : "teste manual";
}

function configSourceLabel(source: AiProviderCatalogEntry["configSource"]): string {
  if (source === "panel") return "Salva no painel";
  if (source === "env") return "Variável de servidor";
  return "Sem credencial";
}

interface ProviderEditorState {
  readonly apiKey: string;
  readonly baseUrl: string;
  readonly model: string;
  readonly pricingMode: "free" | "paid";
  readonly inputPricePerMillionUsd: string;
  readonly outputPricePerMillionUsd: string;
  readonly setAsActive: boolean;
  readonly showApiKey: boolean;
  readonly confirmingClear: boolean;
  readonly fieldError: {
    readonly field: "apiKey" | "baseUrl" | "model" | "pricing" | "form";
    readonly message: string;
  } | null;
}

function AdminAiIntegrationsRoute() {
  const { snapshot, refresh, onSwitchLocalPersona, switchingPersona } = useAdminOutlet();
  const [testingProvider, setTestingProvider] = useState<AiProviderId | "active" | null>(null);
  const [savingGlobal, setSavingGlobal] = useState(false);
  const [savingProviderId, setSavingProviderId] = useState<AiProviderId | null>(null);
  const [clearingProviderId, setClearingProviderId] = useState<AiProviderId | null>(null);
  const [editingProviderId, setEditingProviderId] = useState<AiProviderId | null>(null);
  const [editorState, setEditorState] = useState<ProviderEditorState>({
    apiKey: "",
    baseUrl: "",
    model: "",
    pricingMode: "free",
    inputPricePerMillionUsd: "",
    outputPricePerMillionUsd: "",
    setAsActive: false,
    showApiKey: false,
    confirmingClear: false,
    fieldError: null,
  });
  const [feedback, setFeedback] = useState<{
    readonly ok: boolean;
    readonly message: string;
  } | null>(null);

  const { aiStatus, aiHealth, aiUsageToday, metrics, operator } = snapshot;
  const configuredCount = aiStatus.catalog.filter((provider) => provider.configured).length;
  const configuredWithoutActive = !aiStatus.available && configuredCount > 0;
  const selectedProviderLabel = configuredWithoutActive
    ? "Nenhum provedor ativo"
    : aiStatus.providerLabel;
  const activeHealth = aiStatus.provider ? aiHealth[aiStatus.provider] : undefined;
  const activeProviderPricing = aiStatus.catalog.find(
    (provider) => provider.id === aiStatus.provider,
  );
  const activePricingMissing =
    aiStatus.tier === "paid" && !activeProviderPricing?.pricingConfigured;
  const callsLimitReached =
    aiStatus.maxCallsPerDay > 0 && aiUsageToday.callsToday >= aiStatus.maxCallsPerDay;
  const budgetLimitReached =
    aiStatus.tier !== "local" &&
    aiStatus.dailyBudgetUsd > 0 &&
    aiUsageToday.estimatedCostUsdToday >= aiStatus.dailyBudgetUsd;
  const dailyLimitReached = aiStatus.enabled && (callsLimitReached || budgetLimitReached);

  const statusLabel = !aiStatus.available
    ? configuredWithoutActive
      ? "Nenhum provedor ativo"
      : "Nenhum provedor configurado"
    : !aiStatus.enabled
      ? "Configurada, mas desativada"
      : dailyLimitReached
        ? "Limite diário atingido"
        : activeHealth?.ok === true
          ? "Funcionando no app"
          : activeHealth?.ok === false
            ? "Com falha na conexão"
            : "Ativa · aguardando teste";

  const statusClass = !aiStatus.available
    ? configuredWithoutActive
      ? "bg-amber/20 text-foreground"
      : "bg-secondary text-muted-foreground"
    : !aiStatus.enabled || dailyLimitReached
      ? "bg-amber/20 text-foreground"
      : activeHealth?.ok === true
        ? "bg-saving/12 text-foreground"
        : activeHealth?.ok === false
          ? "bg-destructive/12 text-destructive"
          : "bg-amber/20 text-foreground";

  const operationalSummary = !aiStatus.available
    ? configuredWithoutActive
      ? {
          tone: "warning" as const,
          headline: "Credenciais detectadas sem provedor ativo",
          detail:
            "Há provedores configurados, mas o provedor selecionado não possui credencial ativa. Escolha outro provedor ativo abaixo ou insira a API key correspondente.",
        }
      : {
          tone: "muted" as const,
          headline: "LLM inativa no app",
          detail:
            "Nenhum provedor configurado. Insira uma API key diretamente em um dos cartões abaixo ou defina variáveis de ambiente no servidor.",
        }
    : activePricingMissing
      ? {
          tone: "warning" as const,
          headline: "Tarifa do modelo pendente",
          detail:
            "Informe os preços de entrada e saída por milhão de tokens, consultados na documentação oficial, antes de habilitar chamadas pagas.",
        }
      : !aiStatus.enabled
        ? {
            tone: "warning" as const,
            headline: "Provedor encontrado, mas desligado",
            detail:
              'As credenciais estão presentes no servidor, porém o enriquecimento por IA ainda está desligado. Clique em "Ativar IA no app" ou defina ADMIN_AI_ENRICHMENT_ENABLED=true.',
          }
        : dailyLimitReached
          ? {
              tone: "warning" as const,
              headline: "Pausada pelo limite diário local",
              detail: `Uso registrado hoje: ${aiUsageToday.callsToday} de ${aiStatus.maxCallsPerDay} chamadas (US$ ${aiUsageToday.estimatedCostUsdToday.toFixed(4)} de US$ ${aiStatus.dailyBudgetUsd.toFixed(2)}).`,
            }
          : activeHealth?.ok === true
            ? {
                tone: "ok" as const,
                headline: "LLM respondendo normalmente",
                detail: `${activeHealth.message} Última verificação em ${formatCheckedAt(activeHealth.checkedAt)} (${healthSourceLabel(activeHealth.source)}).`,
              }
            : activeHealth?.ok === false
              ? {
                  tone: "error" as const,
                  headline: "LLM não está respondendo",
                  detail: `${activeHealth.message} Última tentativa em ${formatCheckedAt(activeHealth.checkedAt)} (${healthSourceLabel(activeHealth.source)}).`,
                }
              : {
                  tone: "pending" as const,
                  headline: "Pronta para uso, mas ainda não verificada",
                  detail:
                    "A configuração do provedor está ativa no servidor, mas ainda não há teste ou chamada registrada. Execute o teste abaixo para confirmar se a LLM está respondendo.",
                };

  const testing = testingProvider !== null;
  const mutating = savingGlobal || savingProviderId !== null || clearingProviderId !== null;

  const providerGroups = [
    {
      title: "Opções locais e com faixa gratuita",
      description:
        "A disponibilidade, os limites e o uso comercial dependem das regras atuais de cada provedor.",
      providers: aiStatus.catalog.filter(
        (provider) => provider.id !== "custom" && provider.tier !== "paid",
      ),
    },
    {
      title: "Endpoints compatíveis",
      description:
        "O endpoint pode ser gratuito ou pago. O pescaoferta.com não consegue confirmar a tarifa do serviço apontado.",
      providers: aiStatus.catalog.filter((provider) => provider.id === "custom"),
    },
    {
      title: "Modelos pagos ou com tarifa pendente",
      description:
        "Confirme plano, tarifa, limites e política de dados na documentação oficial antes de habilitar.",
      providers: aiStatus.catalog.filter(
        (provider) => provider.tier === "paid" && provider.id !== "custom",
      ),
    },
  ].filter((group) => group.providers.length > 0);

  async function refreshAfterSuccessfulAction() {
    try {
      await refresh(false);
    } catch {
      // The /admin layout keeps the last snapshot and shows a retry banner.
      // A failed refresh must not turn a confirmed server action into a failure.
    }
  }

  function openProviderEditor(provider: AiProviderCatalogEntry) {
    if (editingProviderId === provider.id) {
      closeProviderEditor();
      return;
    }
    setEditingProviderId(provider.id);
    setEditorState({
      apiKey: "",
      baseUrl: "",
      model: provider.hasPanelConfig ? provider.defaultModel : "",
      pricingMode: provider.tier === "paid" ? "paid" : "free",
      inputPricePerMillionUsd:
        provider.inputPricePerMillionUsd !== null ? String(provider.inputPricePerMillionUsd) : "",
      outputPricePerMillionUsd:
        provider.outputPricePerMillionUsd !== null ? String(provider.outputPricePerMillionUsd) : "",
      setAsActive: aiStatus.activeProviderPreference === provider.id,
      showApiKey: false,
      confirmingClear: false,
      fieldError: null,
    });
  }

  function closeProviderEditor() {
    setEditingProviderId(null);
    setEditorState({
      apiKey: "",
      baseUrl: "",
      model: "",
      pricingMode: "free",
      inputPricePerMillionUsd: "",
      outputPricePerMillionUsd: "",
      setAsActive: false,
      showApiKey: false,
      confirmingClear: false,
      fieldError: null,
    });
  }

  async function handleTestConnection(providerId?: AiProviderId) {
    setTestingProvider(providerId ?? "active");
    setFeedback(null);
    try {
      const result = providerId
        ? await testAiConnection({ data: { providerId } })
        : await testAiConnection();
      setFeedback(
        result.kind === "ok"
          ? { ok: result.data.ok, message: result.data.message }
          : { ok: false, message: result.message },
      );
      await refreshAfterSuccessfulAction();
    } catch {
      setFeedback({
        ok: false,
        message:
          "Não foi possível testar a conexão. Verifique o estado do servidor e tente de novo.",
      });
    } finally {
      setTestingProvider(null);
    }
  }

  async function handleGlobalSettingsChange(next: {
    readonly activeProvider?: AiProviderId | "auto";
    readonly enabled?: boolean;
  }) {
    setSavingGlobal(true);
    setFeedback(null);
    try {
      const result = await saveAiGlobalSettings({ data: next });
      if (result.kind === "ok") {
        setFeedback({ ok: true, message: result.data.message });
        await refreshAfterSuccessfulAction();
      } else {
        setFeedback({ ok: false, message: result.message });
      }
    } catch {
      setFeedback({
        ok: false,
        message: "Não foi possível atualizar a configuração de IA no servidor. Tente novamente.",
      });
    } finally {
      setSavingGlobal(false);
    }
  }

  async function handleSaveProvider(
    event: FormEvent<HTMLFormElement>,
    provider: AiProviderCatalogEntry,
  ) {
    event.preventDefault();
    const urlBased = isUrlBasedProvider(provider.id);
    const trimmedKey = editorState.apiKey.trim();
    const trimmedUrl = editorState.baseUrl.trim();
    const trimmedModel = editorState.model.trim();

    if (!urlBased && !trimmedKey && !provider.hasPanelApiKey && !provider.configured) {
      setEditorState((prev) => ({
        ...prev,
        fieldError: {
          field: "apiKey",
          message: "Informe a chave de API do provedor para salvar.",
        },
      }));
      return;
    }

    if (trimmedKey && trimmedKey.length < 4) {
      setEditorState((prev) => ({
        ...prev,
        fieldError: {
          field: "apiKey",
          message: "A chave de API parece curta demais (mínimo de 4 caracteres).",
        },
      }));
      return;
    }

    if (urlBased && !trimmedUrl && !provider.hasPanelBaseUrl && !provider.configured) {
      setEditorState((prev) => ({
        ...prev,
        fieldError: {
          field: "baseUrl",
          message:
            provider.id === "ollama"
              ? "Informe a URL local do Ollama / LM Studio (ex.: http://127.0.0.1:11434/v1)."
              : "Informe a URL base HTTPS do endpoint compatível com OpenAI.",
        },
      }));
      return;
    }

    if (
      provider.id !== "ollama" &&
      editorState.pricingMode === "paid" &&
      (!editorState.inputPricePerMillionUsd.trim() ||
        !editorState.outputPricePerMillionUsd.trim() ||
        !Number.isFinite(Number(editorState.inputPricePerMillionUsd)) ||
        !Number.isFinite(Number(editorState.outputPricePerMillionUsd)) ||
        Number(editorState.inputPricePerMillionUsd) < 0 ||
        Number(editorState.outputPricePerMillionUsd) < 0 ||
        (Number(editorState.inputPricePerMillionUsd) === 0 &&
          Number(editorState.outputPricePerMillionUsd) === 0))
    ) {
      setEditorState((prev) => ({
        ...prev,
        fieldError: {
          field: "pricing",
          message:
            "Informe tarifas válidas de entrada e saída para este modelo, conforme a fonte oficial.",
        },
      }));
      return;
    }

    setSavingProviderId(provider.id);
    setEditorState((prev) => ({ ...prev, fieldError: null }));
    setFeedback(null);

    try {
      const result = await saveAiProviderConfig({
        data: {
          providerId: provider.id,
          ...(trimmedKey ? { apiKey: trimmedKey } : {}),
          ...(urlBased && trimmedUrl ? { baseUrl: trimmedUrl } : {}),
          model: trimmedModel,
          ...(provider.id !== "ollama"
            ? {
                pricingMode: editorState.pricingMode,
                inputPricePerMillionUsd: editorState.inputPricePerMillionUsd,
                outputPricePerMillionUsd: editorState.outputPricePerMillionUsd,
              }
            : {}),
          setAsActive: editorState.setAsActive,
        },
      });
      if (result.kind === "ok") {
        closeProviderEditor();
        setFeedback({ ok: true, message: result.data.message });
        await refreshAfterSuccessfulAction();
      } else {
        setEditorState((prev) => ({
          ...prev,
          fieldError: { field: "form", message: result.message },
        }));
      }
    } catch {
      setEditorState((prev) => ({
        ...prev,
        fieldError: {
          field: "form",
          message: "Não foi possível salvar a chave no servidor. Seus campos foram preservados.",
        },
      }));
    } finally {
      setSavingProviderId(null);
    }
  }

  async function handleClearProvider(providerId: AiProviderId) {
    setClearingProviderId(providerId);
    setFeedback(null);
    try {
      const result = await clearAiProviderConfig({ data: { providerId } });
      if (result.kind === "ok") {
        closeProviderEditor();
        setFeedback({ ok: true, message: result.data.message });
        await refreshAfterSuccessfulAction();
      } else {
        setEditorState((prev) => ({
          ...prev,
          confirmingClear: false,
          fieldError: { field: "form", message: result.message },
        }));
      }
    } catch {
      setEditorState((prev) => ({
        ...prev,
        confirmingClear: false,
        fieldError: {
          field: "form",
          message: "Não foi possível remover a credencial do painel. Tente novamente.",
        },
      }));
    } finally {
      setClearingProviderId(null);
    }
  }

  return (
    <AdminShell
      operator={operator}
      metrics={metrics}
      onSwitchLocalPersona={onSwitchLocalPersona}
      switchingPersona={switchingPersona}
      title="Integrações LLM"
      subtitle="Conexões de modelos para apoiar a preparação editorial de rascunhos."
    >
      <div className="space-y-6">
        <section
          aria-labelledby="ai-integration-overview"
          className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]"
        >
          <div className="rounded-lg border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="ai-integration-overview"
                  className="flex items-center gap-2 text-base font-semibold text-foreground"
                >
                  <Cpu className="size-4 text-[var(--sol-strong)]" aria-hidden />
                  Estado no servidor
                </h2>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  Insira ou altere chaves de API diretamente nos cartões abaixo ou use variáveis de
                  ambiente. As credenciais são enviadas por POST, salvas com criptografia no
                  servidor e nunca retornam ao navegador.
                </p>
              </div>
              <span
                className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", statusClass)}
                role="status"
              >
                {statusLabel}
              </span>
            </div>

            <div
              className={cn(
                "mt-4 flex items-start gap-3 rounded-lg border px-3.5 py-3",
                operationalSummary.tone === "ok"
                  ? "border-saving/30 bg-saving/8 text-foreground"
                  : operationalSummary.tone === "error"
                    ? "border-destructive/30 bg-destructive/8 text-foreground"
                    : operationalSummary.tone === "warning" || operationalSummary.tone === "pending"
                      ? "border-amber/40 bg-amber/10 text-foreground"
                      : "border-border bg-secondary/40 text-foreground",
              )}
            >
              {operationalSummary.tone === "ok" ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-saving" aria-hidden />
              ) : operationalSummary.tone === "error" ? (
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
              ) : operationalSummary.tone === "warning" || operationalSummary.tone === "pending" ? (
                <Clock className="mt-0.5 size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
              ) : (
                <Activity className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold">{operationalSummary.headline}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {operationalSummary.detail}
                </p>
              </div>
            </div>

            <dl className="mt-5 grid gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-xs font-semibold text-muted-foreground">
                  Provedor selecionado
                </dt>
                <dd className="mt-1 truncate text-sm font-semibold text-foreground">
                  {selectedProviderLabel}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted-foreground">Modelo</dt>
                <dd className="mt-1 truncate font-mono text-sm font-semibold text-foreground">
                  {aiStatus.model}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted-foreground">
                  Configurações detectadas
                </dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {configuredCount} de {aiStatus.catalog.length}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted-foreground">Uso hoje</dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {aiUsageToday.callsToday}/{aiStatus.maxCallsPerDay} chamadas
                </dd>
                <p className="text-[0.7rem] text-muted-foreground">
                  Est. US$ {aiUsageToday.estimatedCostUsdToday.toFixed(4)} / US${" "}
                  {aiStatus.dailyBudgetUsd.toFixed(2)}
                </p>
              </div>
            </dl>

            {operator.canManageSettings ? (
              <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <div className="min-w-0">
                  <label
                    htmlFor="ai-active-provider-select"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Provedor ativo no app
                  </label>
                  <select
                    id="ai-active-provider-select"
                    value={aiStatus.activeProviderPreference}
                    disabled={mutating || testing}
                    onChange={(event) =>
                      void handleGlobalSettingsChange({
                        activeProvider: event.target.value as AiProviderId | "auto",
                      })
                    }
                    className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="auto">Automático (local → faixa gratuita → pago)</option>
                    {aiStatus.catalog.map((provider) => (
                      <option key={provider.id} value={provider.id}>
                        {providerName(provider.id)}
                        {provider.configured ? " (configurado)" : " (sem credencial)"}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  disabled={
                    mutating ||
                    testing ||
                    (!aiStatus.available && !aiStatus.enabledPreference) ||
                    (!aiStatus.enabledPreference && activePricingMissing)
                  }
                  onClick={() =>
                    void handleGlobalSettingsChange({ enabled: !aiStatus.enabledPreference })
                  }
                  data-ai-toggle="true"
                  className={cn(
                    "inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                    aiStatus.enabledPreference
                      ? "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/15"
                      : "border-saving/40 bg-saving/12 text-foreground hover:bg-saving/20",
                  )}
                >
                  {savingGlobal ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <Power className="size-4" aria-hidden />
                  )}
                  {aiStatus.enabledPreference ? "Pausar IA no app" : "Ativar IA no app"}
                </button>
              </div>
            ) : (
              <p className="mt-4 flex items-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
                <Lock className="size-3.5 shrink-0" aria-hidden />
                <span>
                  Somente o perfil Gestor (owner) pode inserir ou alterar chaves de API, ativar
                  provedores ou executar testes de conexão.
                </span>
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <button
                type="button"
                disabled={
                  testing ||
                  mutating ||
                  !aiStatus.enabled ||
                  activePricingMissing ||
                  !operator.canManageSettings
                }
                onClick={() => void handleTestConnection()}
                data-ai-primary-action="true"
                className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {testingProvider === "active" ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Sparkles className="size-4" aria-hidden />
                )}
                {testingProvider === "active"
                  ? "Testando conexão…"
                  : aiStatus.enabled
                    ? "Testar provedor ativo"
                    : "Ative um provedor para testar"}
              </button>
              <p className="text-xs text-muted-foreground">
                O teste envia uma requisição curta e pode consumir cota ou gerar cobrança.
              </p>
            </div>

            {feedback ? (
              <p
                role={feedback.ok ? undefined : "alert"}
                aria-live="polite"
                className={cn(
                  "mt-3 flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold",
                  feedback.ok ? "bg-saving/12 text-saving" : "bg-destructive/10 text-destructive",
                )}
              >
                {feedback.ok ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
                ) : (
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                )}
                <span>{feedback.message}</span>
              </p>
            ) : null}
          </div>

          <aside className="rounded-xl border border-border bg-background p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
              <Lock className="size-4 text-saving" aria-hidden />
              Como conectar
            </h2>
            <ol className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--sol-soft)] text-xs font-semibold text-[var(--sol-strong)]">
                  1
                </span>
                <span>Escolha um provedor e confira preço, limites e política de dados.</span>
              </li>
              <li className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--sol-soft)] text-xs font-semibold text-[var(--sol-strong)]">
                  2
                </span>
                <span>
                  Clique em <strong>Inserir API key</strong> no cartão do provedor abaixo (ou defina
                  as variáveis no servidor, nunca com prefixo{" "}
                  <code className="font-mono text-xs">VITE_</code>).
                </span>
              </li>
              <li className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--sol-soft)] text-xs font-semibold text-[var(--sol-strong)]">
                  3
                </span>
                <span>
                  Escolha o provedor ativo e clique em <strong>Ativar IA no app</strong> (ou defina{" "}
                  <code className="font-mono text-xs">ADMIN_AI_ENRICHMENT_ENABLED=true</code>).
                </span>
              </li>
              <li className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--sol-soft)] text-xs font-semibold text-[var(--sol-strong)]">
                  4
                </span>
                <span>Execute o teste de conexão para confirmar que a LLM está respondendo.</span>
              </li>
            </ol>
            <p className="mt-4 rounded-lg border border-border bg-card px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
              O serviço atual usa LLMs para sugerir título, descrição, categoria e destaques em
              rascunhos. Uma pessoa ainda precisa revisar cada sugestão; preço, estoque e validade
              não são alterados pela IA.
            </p>
          </aside>
        </section>

        <section aria-labelledby="supported-providers" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 id="supported-providers" className="text-lg font-semibold text-foreground">
                Provedores reconhecidos pelo serviço
              </h2>
              <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                A lista mostra somente adaptadores já existentes no pescaoferta.com. Chaves salvas
                pelo painel têm prioridade sobre variáveis de ambiente para o mesmo provedor.
              </p>
            </div>
            <span className="rounded-lg bg-secondary px-2.5 py-1.5 font-mono text-xs font-semibold text-foreground">
              AI_PROVIDER
            </span>
          </div>

          {providerGroups.map((group) => (
            <div key={group.title}>
              <div className="mb-3">
                <h3 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
                  {group.title}
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">{group.description}</p>
              </div>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {group.providers.map((provider) => {
                  const selected = aiStatus.provider === provider.id;
                  const tier = providerTier(provider.tier, provider.pricingConfigured);
                  const health = aiHealth[provider.id];
                  const isTestingThis = testingProvider === provider.id;
                  const isEditingThis = editingProviderId === provider.id;
                  const isSavingThis = savingProviderId === provider.id;
                  const isClearingThis = clearingProviderId === provider.id;
                  const urlBased = isUrlBasedProvider(provider.id);

                  const providerStatus = selected
                    ? aiStatus.enabled
                      ? "Em uso"
                      : "Selecionado, mas desativado"
                    : provider.configured
                      ? provider.id === "custom"
                        ? "Endpoint detectado"
                        : "Credencial detectada"
                      : "Sem configuração detectada";

                  const editButtonLabel = isEditingThis
                    ? "Fechar edição"
                    : urlBased
                      ? provider.hasPanelBaseUrl
                        ? "Alterar conexão"
                        : "Configurar conexão"
                      : provider.hasPanelApiKey
                        ? "Alterar API key"
                        : provider.configured
                          ? "Substituir API key"
                          : "Inserir API key";

                  const formId = `provider-config-form-${provider.id}`;
                  const apiKeyInputId = `provider-api-key-${provider.id}`;
                  const baseUrlInputId = `provider-base-url-${provider.id}`;
                  const modelInputId = `provider-model-${provider.id}`;
                  const pricingModeInputId = `provider-pricing-mode-${provider.id}`;
                  const inputRateInputId = `provider-input-rate-${provider.id}`;
                  const outputRateInputId = `provider-output-rate-${provider.id}`;
                  const errorMessageId = `provider-error-${provider.id}`;

                  return (
                    <article
                      key={provider.id}
                      className={cn(
                        "flex min-h-52 flex-col justify-between rounded-xl border bg-card p-4",
                        selected || isEditingThis ? "border-primary shadow-sm" : "border-border",
                      )}
                    >
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h4 className="font-semibold text-foreground">
                            {providerName(provider.id)}
                          </h4>
                          <span
                            className={cn(
                              "rounded-full px-2 py-1 text-[0.68rem] font-semibold",
                              tier.className,
                            )}
                          >
                            {tier.label}
                          </span>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <p
                            className={cn(
                              "text-xs font-semibold",
                              selected && aiStatus.enabled
                                ? "text-saving"
                                : provider.configured
                                  ? "text-foreground"
                                  : "text-muted-foreground",
                            )}
                          >
                            {providerStatus}
                          </p>
                          {provider.configured ? (
                            <span className="rounded-full bg-secondary px-2 py-0.5 text-[0.65rem] font-semibold text-muted-foreground">
                              {configSourceLabel(provider.configSource)}
                            </span>
                          ) : null}
                        </div>
                        {provider.configured ? (
                          <p
                            className={cn(
                              "mt-1.5 flex items-center gap-1.5 text-xs",
                              health?.ok === true
                                ? "font-semibold text-saving"
                                : health?.ok === false
                                  ? "font-semibold text-destructive"
                                  : "text-muted-foreground",
                            )}
                          >
                            {health?.ok === true ? (
                              <>
                                <CheckCircle2 className="size-3.5 shrink-0" aria-hidden />
                                <span>
                                  Funcionando
                                  {health.latencyMs !== null
                                    ? ` · ${health.latencyMs} ms`
                                    : ""} · {formatCheckedAt(health.checkedAt)}
                                </span>
                              </>
                            ) : health?.ok === false ? (
                              <>
                                <AlertCircle className="size-3.5 shrink-0" aria-hidden />
                                <span>
                                  {health.source === "app_enrichment"
                                    ? "Falha no último enriquecimento"
                                    : "Falha no último teste"}{" "}
                                  · {formatCheckedAt(health.checkedAt)}
                                </span>
                              </>
                            ) : (
                              <>
                                <Clock className="size-3.5 shrink-0" aria-hidden />
                                <span>Ainda não verificado</span>
                              </>
                            )}
                          </p>
                        ) : null}
                        <dl className="mt-3 space-y-2 border-t border-border pt-3 text-xs">
                          <div className="flex items-start justify-between gap-3">
                            <dt className="text-muted-foreground">
                              {provider.id === "custom" ? "Endpoint" : "Variável de acesso"}
                            </dt>
                            <dd className="text-right font-mono font-semibold text-foreground">
                              {provider.id === "custom"
                                ? "AI_BASE_URL · AI_API_KEY opcional"
                                : provider.envVarKey}
                            </dd>
                          </div>
                          <div className="flex items-start justify-between gap-3">
                            <dt className="text-muted-foreground">Variável do modelo</dt>
                            <dd className="text-right font-mono font-semibold text-foreground">
                              {provider.modelEnvVar}
                            </dd>
                          </div>
                          {provider.configured ? (
                            <div className="flex items-start justify-between gap-3">
                              <dt className="text-muted-foreground">Modelo no serviço</dt>
                              <dd className="max-w-[60%] truncate text-right font-mono font-semibold text-foreground">
                                {provider.defaultModel}
                              </dd>
                            </div>
                          ) : null}
                          {provider.tier === "paid" ? (
                            <div className="mt-2 border-t border-border pt-2 text-xs">
                              <dt className="text-muted-foreground">Tarifa por milhão de tokens</dt>
                              <dd className="mt-1 font-mono font-semibold text-foreground">
                                {provider.pricingConfigured
                                  ? `Entrada US$ ${provider.inputPricePerMillionUsd?.toFixed(6)} · saída US$ ${provider.outputPricePerMillionUsd?.toFixed(6)}`
                                  : "Pendente para este modelo"}
                              </dd>
                            </div>
                          ) : null}
                        </dl>

                        {isEditingThis && operator.canManageSettings ? (
                          <form
                            id={formId}
                            method="post"
                            noValidate
                            onSubmit={(event) => void handleSaveProvider(event, provider)}
                            className="mt-4 space-y-3 rounded-lg border border-primary/30 bg-background p-3"
                          >
                            {urlBased ? (
                              <div>
                                <label
                                  htmlFor={baseUrlInputId}
                                  className="block text-xs font-semibold text-foreground"
                                >
                                  {provider.id === "ollama"
                                    ? "URL do servidor local"
                                    : "URL base HTTPS do endpoint"}
                                </label>
                                <input
                                  id={baseUrlInputId}
                                  type="url"
                                  autoComplete="off"
                                  spellCheck={false}
                                  value={editorState.baseUrl}
                                  onChange={(event) =>
                                    setEditorState((prev) => ({
                                      ...prev,
                                      baseUrl: event.target.value,
                                      fieldError:
                                        prev.fieldError?.field === "baseUrl"
                                          ? null
                                          : prev.fieldError,
                                    }))
                                  }
                                  aria-invalid={editorState.fieldError?.field === "baseUrl"}
                                  aria-describedby={
                                    editorState.fieldError?.field === "baseUrl"
                                      ? errorMessageId
                                      : undefined
                                  }
                                  placeholder={
                                    provider.configSource === "panel"
                                      ? "Preencha apenas para substituir a URL salva"
                                      : provider.id === "ollama"
                                        ? "http://127.0.0.1:11434/v1"
                                        : "https://api.provedor.com/v1"
                                  }
                                  className="mt-1 min-h-9 w-full rounded-lg border border-input bg-card px-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                />
                              </div>
                            ) : null}

                            <div>
                              <label
                                htmlFor={apiKeyInputId}
                                className="block text-xs font-semibold text-foreground"
                              >
                                {urlBased ? "API key (opcional)" : "API key"}
                              </label>
                              <div className="mt-1 flex items-center gap-1.5">
                                <input
                                  id={apiKeyInputId}
                                  type={editorState.showApiKey ? "text" : "password"}
                                  autoComplete="new-password"
                                  spellCheck={false}
                                  value={editorState.apiKey}
                                  onChange={(event) =>
                                    setEditorState((prev) => ({
                                      ...prev,
                                      apiKey: event.target.value,
                                      fieldError:
                                        prev.fieldError?.field === "apiKey"
                                          ? null
                                          : prev.fieldError,
                                    }))
                                  }
                                  aria-invalid={editorState.fieldError?.field === "apiKey"}
                                  aria-describedby={
                                    editorState.fieldError?.field === "apiKey"
                                      ? errorMessageId
                                      : undefined
                                  }
                                  placeholder={
                                    provider.hasPanelApiKey
                                      ? "Digite uma nova chave para substituir"
                                      : "Cole a API key do provedor"
                                  }
                                  className="min-h-9 min-w-0 flex-1 rounded-lg border border-input bg-card px-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                />
                                <button
                                  type="button"
                                  aria-label={
                                    editorState.showApiKey ? "Ocultar API key" : "Mostrar API key"
                                  }
                                  onClick={() =>
                                    setEditorState((prev) => ({
                                      ...prev,
                                      showApiKey: !prev.showApiKey,
                                    }))
                                  }
                                  className="grid size-9 shrink-0 place-items-center rounded-lg border border-input bg-card text-muted-foreground hover:text-foreground"
                                >
                                  {editorState.showApiKey ? (
                                    <EyeOff className="size-3.5" aria-hidden />
                                  ) : (
                                    <Eye className="size-3.5" aria-hidden />
                                  )}
                                </button>
                              </div>
                              {provider.hasPanelApiKey ? (
                                <p className="mt-1 text-[0.7rem] text-muted-foreground">
                                  Chave já salva com criptografia no servidor. Deixe em branco para
                                  manter a chave atual.
                                </p>
                              ) : null}
                            </div>

                            <div>
                              <label
                                htmlFor={modelInputId}
                                className="block text-xs font-semibold text-foreground"
                              >
                                Modelo (opcional)
                              </label>
                              <input
                                id={modelInputId}
                                type="text"
                                autoComplete="off"
                                spellCheck={false}
                                value={editorState.model}
                                onChange={(event) => {
                                  const model = event.target.value;
                                  const changedModel = model.trim() !== provider.defaultModel;
                                  setEditorState((prev) => ({
                                    ...prev,
                                    model,
                                    ...(changedModel
                                      ? {
                                          inputPricePerMillionUsd: "",
                                          outputPricePerMillionUsd: "",
                                        }
                                      : {}),
                                    fieldError:
                                      prev.fieldError?.field === "model" ||
                                      prev.fieldError?.field === "pricing"
                                        ? null
                                        : prev.fieldError,
                                  }));
                                }}
                                aria-invalid={editorState.fieldError?.field === "model"}
                                aria-describedby={
                                  editorState.fieldError?.field === "model"
                                    ? errorMessageId
                                    : undefined
                                }
                                placeholder={provider.defaultModel}
                                className="mt-1 min-h-9 w-full rounded-lg border border-input bg-card px-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                              />
                            </div>

                            {provider.id !== "ollama" ? (
                              <div className="space-y-3 rounded-lg border border-border bg-card p-2.5">
                                <div>
                                  <label
                                    htmlFor={pricingModeInputId}
                                    className="block text-xs font-semibold text-foreground"
                                  >
                                    Cobrança do modelo
                                  </label>
                                  <select
                                    id={pricingModeInputId}
                                    value={editorState.pricingMode}
                                    onChange={(event) =>
                                      setEditorState((prev) => ({
                                        ...prev,
                                        pricingMode: event.target.value as "free" | "paid",
                                        fieldError:
                                          prev.fieldError?.field === "pricing"
                                            ? null
                                            : prev.fieldError,
                                      }))
                                    }
                                    className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                  >
                                    <option value="free">Faixa gratuita</option>
                                    <option value="paid">Pago por uso</option>
                                  </select>
                                </div>
                                {editorState.pricingMode === "paid" ? (
                                  <div className="grid gap-2 sm:grid-cols-2">
                                    <div>
                                      <label
                                        htmlFor={inputRateInputId}
                                        className="block text-xs font-semibold text-foreground"
                                      >
                                        Entrada · US$ por 1 milhão de tokens
                                      </label>
                                      <input
                                        id={inputRateInputId}
                                        type="number"
                                        min="0"
                                        step="any"
                                        inputMode="decimal"
                                        value={editorState.inputPricePerMillionUsd}
                                        onChange={(event) =>
                                          setEditorState((prev) => ({
                                            ...prev,
                                            inputPricePerMillionUsd: event.target.value,
                                            fieldError:
                                              prev.fieldError?.field === "pricing"
                                                ? null
                                                : prev.fieldError,
                                          }))
                                        }
                                        aria-invalid={editorState.fieldError?.field === "pricing"}
                                        aria-describedby={
                                          editorState.fieldError?.field === "pricing"
                                            ? errorMessageId
                                            : undefined
                                        }
                                        className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                      />
                                    </div>
                                    <div>
                                      <label
                                        htmlFor={outputRateInputId}
                                        className="block text-xs font-semibold text-foreground"
                                      >
                                        Saída · US$ por 1 milhão de tokens
                                      </label>
                                      <input
                                        id={outputRateInputId}
                                        type="number"
                                        min="0"
                                        step="any"
                                        inputMode="decimal"
                                        value={editorState.outputPricePerMillionUsd}
                                        onChange={(event) =>
                                          setEditorState((prev) => ({
                                            ...prev,
                                            outputPricePerMillionUsd: event.target.value,
                                            fieldError:
                                              prev.fieldError?.field === "pricing"
                                                ? null
                                                : prev.fieldError,
                                          }))
                                        }
                                        aria-invalid={editorState.fieldError?.field === "pricing"}
                                        aria-describedby={
                                          editorState.fieldError?.field === "pricing"
                                            ? errorMessageId
                                            : undefined
                                        }
                                        className="mt-1 min-h-9 w-full rounded-lg border border-input bg-background px-2.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                      />
                                    </div>
                                  </div>
                                ) : null}
                                <p className="text-[0.7rem] leading-relaxed text-muted-foreground">
                                  Confira a tarifa e a franquia na documentação oficial. A reserva
                                  local estima o custo da chamada e não limita a cobrança feita pelo
                                  provedor.
                                </p>
                              </div>
                            ) : null}

                            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                              <input
                                type="checkbox"
                                checked={editorState.setAsActive}
                                onChange={(event) =>
                                  setEditorState((prev) => ({
                                    ...prev,
                                    setAsActive: event.target.checked,
                                  }))
                                }
                                className="size-4 accent-primary"
                              />
                              <span>Definir como provedor ativo</span>
                            </label>

                            {editorState.fieldError ? (
                              <p
                                id={errorMessageId}
                                role="alert"
                                className="rounded-md bg-destructive/10 px-2.5 py-1.5 text-xs font-semibold text-destructive"
                              >
                                {editorState.fieldError.message}
                              </p>
                            ) : null}

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <button
                                type="submit"
                                disabled={isSavingThis || isClearingThis}
                                data-ai-primary-action="true"
                                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-95 disabled:opacity-60"
                              >
                                {isSavingThis ? (
                                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                                ) : (
                                  <KeyRound className="size-3.5" aria-hidden />
                                )}
                                {isSavingThis ? "Salvando…" : "Salvar no servidor"}
                              </button>
                              <button
                                type="button"
                                disabled={isSavingThis || isClearingThis}
                                onClick={closeProviderEditor}
                                className="inline-flex min-h-8 items-center rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground hover:bg-secondary/70"
                              >
                                Cancelar
                              </button>
                              {provider.hasPanelConfig ? (
                                editorState.confirmingClear ? (
                                  <button
                                    type="button"
                                    disabled={isClearingThis}
                                    onClick={() => void handleClearProvider(provider.id)}
                                    className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-destructive px-2.5 text-xs font-semibold text-destructive-foreground"
                                  >
                                    {isClearingThis ? (
                                      <Loader2 className="size-3.5 animate-spin" aria-hidden />
                                    ) : (
                                      <Trash2 className="size-3.5" aria-hidden />
                                    )}
                                    Confirmar remoção
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isSavingThis}
                                    onClick={() =>
                                      setEditorState((prev) => ({
                                        ...prev,
                                        confirmingClear: true,
                                      }))
                                    }
                                    className="ml-auto inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-destructive hover:bg-destructive/10"
                                  >
                                    <Trash2 className="size-3.5" aria-hidden />
                                    Remover
                                  </button>
                                )
                              ) : null}
                            </div>
                          </form>
                        ) : null}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        {operator.canManageSettings ? (
                          <button
                            type="button"
                            disabled={mutating || testing}
                            aria-expanded={isEditingThis}
                            aria-controls={formId}
                            data-ai-primary-action={!isEditingThis ? "true" : undefined}
                            onClick={() => openProviderEditor(provider)}
                            className={cn(
                              "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                              isEditingThis
                                ? "border border-border bg-card text-foreground hover:bg-secondary/70"
                                : "bg-primary text-primary-foreground hover:opacity-95",
                            )}
                          >
                            <KeyRound className="size-3.5" aria-hidden />
                            {editButtonLabel}
                          </button>
                        ) : null}
                        {provider.configured && operator.canManageSettings ? (
                          <button
                            type="button"
                            disabled={testing || mutating}
                            onClick={() => void handleTestConnection(provider.id)}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-secondary px-3 text-xs font-semibold text-foreground hover:bg-secondary/80 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isTestingThis ? (
                              <Loader2 className="size-3.5 animate-spin" aria-hidden />
                            ) : (
                              <RefreshCw className="size-3.5" aria-hidden />
                            )}
                            {isTestingThis ? "Testando…" : "Testar provedor"}
                          </button>
                        ) : null}
                        <a
                          href={provider.docsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-accent hover:bg-secondary/70"
                        >
                          Documentação do provedor
                          <ExternalLink className="size-3.5" aria-hidden />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        <section className="rounded-xl border border-amber/50 bg-amber/10 p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[var(--sol-strong)]" aria-hidden />
            <div>
              <h2 className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">
                Revise antes de habilitar
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-foreground/80">
                A presença de uma credencial não confirma que a chave funciona, que há cota
                disponível ou que o plano continua gratuito. Endpoints personalizados podem cobrar
                por uso. Limites e custos exibidos por telemetria são estimativas locais, não a
                fatura do provedor.
              </p>
            </div>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
          <p>
            Use a curadoria comunitária para descobrir opções; confirme cada detalhe na fonte
            oficial.
          </p>
          <a
            href="https://github.com/ShaikhWarsi/free-ai-tools"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-8 items-center gap-1 font-semibold text-accent hover:underline"
          >
            Abrir repositório de referência
            <ArrowUpRight className="size-3.5" aria-hidden />
          </a>
        </footer>
      </div>
    </AdminShell>
  );
}
