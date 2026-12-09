import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BellOff,
  Download,
  FileText,
  KeyRound,
  LoaderCircle,
  Lock,
  LogOut,
  Mail,
  MonitorSmartphone,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { AccountConfirmDialog } from "@/components/account/account-confirm-dialog";
import { AccountDeletionDialog } from "@/components/account/account-deletion-dialog";
import { AccountMfaSection } from "@/components/account/account-mfa-section";
import { EmailChangeDialog } from "@/components/account/account-tool-dialogs";
import { PasswordChangeDialog } from "@/components/account/password-change-dialog";
import { ProfileForm } from "@/components/auth/profile-form";
import { CookiePreferencesPanel } from "@/components/legal/cookie-preferences-panel";
import { Switch } from "@/components/ui/switch";
import { accountKeys } from "@/hooks/use-account";
import { accountErrorMessage } from "@/lib/account-feedback";
import { exportAccountData, signOutSessions } from "@/services/account-service";

export interface AccountProfileSectionProps {
  readonly userId: string;
  readonly email: string;
  readonly fullName: string;
  readonly isProfileLoading: boolean;
  readonly profileError: Error | null;
  readonly isRefetchingProfile: boolean;
  readonly onRetryProfile: () => void;
  readonly isLoggingOut: boolean;
  readonly isMutating: boolean;
  readonly onLogout: () => void;
}

/**
 * Aba "Perfil e segurança":
 * - Edição real de nome (ProfileForm com POST e validação)
 * - Troca de e-mail real via Supabase Auth (EmailChangeDialog)
 * - Encerramento real de outras sessões ou de todos os dispositivos
 * - Exportação real de dados da conta em JSON (LGPD)
 * - Exclusão definitiva após confirmação por código de e-mail e confirmação explícita.
 */
export function AccountProfileSection({
  userId,
  email,
  fullName,
  isProfileLoading,
  profileError,
  isRefetchingProfile,
  onRetryProfile,
  isLoggingOut,
  isMutating,
  onLogout,
}: AccountProfileSectionProps) {
  const client = useQueryClient();
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [accountDeletionOpen, setAccountDeletionOpen] = useState(false);
  const [confirmGlobalLogoutOpen, setConfirmGlobalLogoutOpen] = useState(false);

  const sessionsMutation = useMutation({
    mutationFn: (scope: "others" | "global") =>
      signOutSessions({ data: { scope }, signal: AbortSignal.timeout(30000) }),
    onSuccess: async (_, scope) => {
      if (scope === "others") {
        toast.success("Sessões em outros dispositivos encerradas.");
        return;
      }
      await client.cancelQueries({ queryKey: accountKeys.private });
      client.removeQueries({ queryKey: accountKeys.private });
      window.location.assign("/");
    },
    onError: (error) => {
      toast.error(
        accountErrorMessage(error, "Não foi possível atualizar suas sessões. Tente novamente."),
      );
    },
  });

  const exportMutation = useMutation({
    mutationFn: () => exportAccountData({ signal: AbortSignal.timeout(30000) }),
    onSuccess: (payload) => {
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const dateTag = payload.exportedAt.slice(0, 10);
      const link = document.createElement("a");
      link.href = url;
      link.download = `toliso-meus-dados-${dateTag}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Seus dados foram exportados em JSON.");
    },
    onError: (error) => {
      toast.error(
        accountErrorMessage(error, "Não foi possível exportar seus dados agora. Tente novamente."),
      );
    },
  });

  const isRevokingOthers = sessionsMutation.isPending && sessionsMutation.variables === "others";
  const isRevokingGlobal = sessionsMutation.isPending && sessionsMutation.variables === "global";

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      {/* Dados do perfil (funcional) */}
      <section aria-labelledby="profile-heading" className="sol-card p-5 sm:p-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
          <UserRound className="size-3.5" strokeWidth={2.2} aria-hidden />
          Seus dados
        </span>
        <h2 id="profile-heading" className="mt-3 text-2xl font-extrabold text-foreground">
          Editar perfil
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Mantenha seu nome atualizado. As alterações são salvas diretamente na sua conta.
        </p>

        {isProfileLoading ? (
          <div role="status" aria-busy="true" className="mt-6 max-w-lg space-y-4">
            <span className="sr-only">Carregando perfil…</span>
            <div className="h-11 w-full animate-pulse rounded-2xl bg-secondary" />
            <div className="h-14 w-full animate-pulse rounded-2xl bg-secondary" />
            <div className="h-11 w-44 animate-pulse rounded-full bg-secondary" />
          </div>
        ) : profileError ? (
          <div
            role="alert"
            className="mt-6 rounded-[1.5rem] border border-destructive/25 bg-destructive/5 p-5"
          >
            <p className="text-sm font-semibold text-destructive">{profileError.message}</p>
            <button
              type="button"
              disabled={isRefetchingProfile}
              aria-busy={isRefetchingProfile}
              onClick={onRetryProfile}
              className="sol-pill-ghost mt-4 text-sm"
            >
              {isRefetchingProfile ? "Tentando novamente…" : "Tentar novamente"}
            </button>
          </div>
        ) : (
          <ProfileForm key={userId} email={email} fullName={fullName} userId={userId} />
        )}
      </section>

      {/* Coluna lateral: ações reais de segurança + dados */}
      <div className="space-y-6">
        <section aria-labelledby="security-heading" className="sol-card p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
              <Lock className="size-4" strokeWidth={2.2} aria-hidden />
            </span>
            <div>
              <h2 id="security-heading" className="text-lg font-extrabold text-foreground">
                Acesso e segurança
              </h2>
              <p className="text-xs text-muted-foreground">
                Proteja sua entrada no pescapromo.com.
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-secondary/70 p-4 text-xs leading-relaxed text-muted-foreground">
            <p className="font-bold text-foreground">Sessão protegida por cookie HttpOnly</p>
            <p className="mt-1">
              Sua autenticação não expõe tokens na URL. Para trocar a senha, confirme sua senha
              atual. A troca de e-mail depende da confirmação solicitada.
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => setPasswordDialogOpen(true)}
              className="sol-pill-ghost w-full justify-between text-sm"
            >
              <span className="inline-flex items-center gap-2">
                <KeyRound className="size-4 text-[var(--sol-strong)]" aria-hidden />
                Alterar senha
              </span>
              <ArrowRight className="size-4 shrink-0" aria-hidden />
            </button>

            <Link to="/recuperar-senha" className="sol-pill-ghost w-full justify-between text-sm">
              <span className="inline-flex items-center gap-2">
                <KeyRound className="size-4 text-[var(--sol-strong)]" aria-hidden />
                Esqueci minha senha atual
              </span>
              <ArrowRight className="size-4 shrink-0" aria-hidden />
            </Link>

            <button
              type="button"
              onClick={() => setEmailDialogOpen(true)}
              className="sol-pill-ghost w-full justify-between text-sm"
            >
              <span className="inline-flex items-center gap-2">
                <Mail className="size-4 text-[var(--sol-strong)]" aria-hidden />
                Alterar e-mail de acesso
              </span>
              <ArrowRight className="size-4 shrink-0" aria-hidden />
            </button>

            <button
              type="button"
              disabled={sessionsMutation.isPending || isMutating}
              aria-busy={isRevokingOthers}
              onClick={() => sessionsMutation.mutate("others")}
              className="sol-pill-ghost w-full justify-between text-sm"
            >
              <span className="inline-flex items-center gap-2">
                {isRevokingOthers ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : (
                  <MonitorSmartphone className="size-4 text-[var(--sol-strong)]" aria-hidden />
                )}
                {isRevokingOthers
                  ? "Encerrando outras sessões…"
                  : "Encerrar sessões em outros dispositivos"}
              </span>
            </button>

            <button
              type="button"
              disabled={isMutating || sessionsMutation.isPending}
              aria-busy={isLoggingOut}
              onClick={onLogout}
              className="sol-pill-ghost w-full justify-between text-sm hover:border-destructive hover:text-destructive"
            >
              <span className="inline-flex items-center gap-2">
                {isLoggingOut ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : (
                  <LogOut className="size-4" aria-hidden />
                )}
                {isLoggingOut ? "Saindo…" : "Sair apenas deste dispositivo"}
              </span>
            </button>

            <button
              type="button"
              disabled={isMutating || sessionsMutation.isPending}
              aria-busy={isRevokingGlobal}
              onClick={() => setConfirmGlobalLogoutOpen(true)}
              className="sol-pill-ghost w-full justify-between text-sm hover:border-destructive hover:text-destructive"
            >
              <span className="inline-flex items-center gap-2">
                {isRevokingGlobal ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : (
                  <LogOut className="size-4" aria-hidden />
                )}
                {isRevokingGlobal ? "Encerrando tudo…" : "Sair de todos os dispositivos"}
              </span>
            </button>
          </div>

          <AccountMfaSection userId={userId} />
        </section>

        <section aria-labelledby="account-data-heading" className="sol-card p-5 sm:p-6">
          <h2 id="account-data-heading" className="text-lg font-extrabold text-foreground">
            Seus dados e portabilidade
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Baixe uma cópia em JSON do seu perfil, favoritos e histórico salvos na sua conta.
          </p>

          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              disabled={exportMutation.isPending}
              aria-busy={exportMutation.isPending}
              onClick={() => exportMutation.mutate()}
              className="sol-pill-ghost w-full justify-between text-sm"
            >
              <span className="inline-flex items-center gap-2">
                {exportMutation.isPending ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Download className="size-4 text-[var(--sol-strong)]" aria-hidden />
                )}
                {exportMutation.isPending ? "Preparando arquivo…" : "Exportar meus dados (JSON)"}
              </span>
              <ArrowRight className="size-4 shrink-0" aria-hidden />
            </button>

            <button
              type="button"
              onClick={() => setAccountDeletionOpen(true)}
              className="sol-pill-ghost w-full justify-between text-sm hover:border-destructive hover:text-destructive"
            >
              <span className="inline-flex items-center gap-2">
                <Trash2 className="size-4" aria-hidden />
                Solicitar exclusão da conta
              </span>
              <ArrowRight className="size-4 shrink-0" aria-hidden />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-3 border-t border-border pt-4 text-xs font-bold">
            <Link
              to="/privacidade"
              className="text-[var(--sol-strong)] underline underline-offset-4"
            >
              Política de privacidade
            </Link>
            <Link to="/ajuda" className="text-[var(--sol-strong)] underline underline-offset-4">
              Central de ajuda
            </Link>
          </div>
        </section>
      </div>

      <EmailChangeDialog
        currentEmail={email}
        open={emailDialogOpen}
        onOpenChange={setEmailDialogOpen}
      />
      <PasswordChangeDialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen} />
      <AccountDeletionDialog
        open={accountDeletionOpen}
        onOpenChange={setAccountDeletionOpen}
        userId={userId}
        email={email}
      />

      <AccountConfirmDialog
        open={confirmGlobalLogoutOpen}
        onOpenChange={setConfirmGlobalLogoutOpen}
        title="Sair de todos os dispositivos?"
        description="Esta ação encerra sua sessão neste navegador e em todos os outros aparelhos conectados à sua conta."
        confirmLabel="Sair de todos"
        pendingLabel="Encerrando sessões…"
        isPending={isRevokingGlobal}
        onConfirm={() => {
          setConfirmGlobalLogoutOpen(false);
          sessionsMutation.mutate("global");
        }}
      />
    </div>
  );
}

export interface AccountPrivacySectionProps {
  readonly localToolsCount: number;
  readonly onResetLocalTools: () => void;
}

/**
 * Aba "Privacidade e cookies": integra o painel real de cookies do app,
 * limpeza das ferramentas locais do navegador, links legais verdadeiros e
 * wireframe das preferências futuras de comunicação.
 */
export function AccountPrivacySection({
  localToolsCount,
  onResetLocalTools,
}: AccountPrivacySectionProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  return (
    <div className="space-y-6">
      <section aria-labelledby="privacy-cookies-heading" className="sol-card p-5 sm:p-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
          <ShieldCheck className="size-3.5" strokeWidth={2.2} aria-hidden />
          Privacidade e cookies
        </span>
        <h2 id="privacy-cookies-heading" className="mt-3 text-2xl font-extrabold text-foreground">
          Você no controle das suas preferências.
        </h2>
        <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
          Ajuste abaixo as categorias de cookies usadas neste dispositivo. Suas escolhas ficam
          registradas localmente e podem ser revisadas a qualquer momento.
        </p>

        <div className="mt-6">
          <CookiePreferencesPanel />
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-[1.5rem] border border-border bg-secondary/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-foreground">
              Preferências locais do painel neste navegador
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Metas de preço, cupons salvos, listas personalizadas e categorias de interesse ficam
              armazenados apenas neste dispositivo ({localToolsCount}{" "}
              {localToolsCount === 1 ? "registro" : "registros"}).
            </p>
          </div>
          <button
            type="button"
            disabled={localToolsCount === 0}
            onClick={() => setConfirmResetOpen(true)}
            className="sol-pill-ghost shrink-0 text-xs disabled:cursor-not-allowed disabled:opacity-55"
          >
            <Trash2 className="size-3.5" aria-hidden />
            Limpar dados locais
          </button>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Preferências futuras de comunicação (wireframe honesto) */}
        <section aria-labelledby="comms-wireframe-heading" className="sol-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="comms-wireframe-heading" className="text-lg font-extrabold text-foreground">
              Preferências de avisos
            </h2>
            <span className="rounded-full border border-border bg-secondary px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Em breve
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            Nenhum aviso promocional, alerta automático por e-mail ou notificação push está ativo no
            momento. Abaixo está o desenho dos controles previstos.
          </p>

          <ul className="mt-5 space-y-4">
            {[
              {
                id: "wire-email-summary",
                title: "Resumo semanal de achados",
                description: "Curadoria de ofertas revisadas para o seu e-mail.",
              },
              {
                id: "wire-price-drop",
                title: "Avisos por e-mail de meta atingida",
                description: "Notificação automática quando um produto atingir sua meta.",
              },
              {
                id: "wire-browser-push",
                title: "Notificações no navegador",
                description: "Alertas pontuais sem precisar abrir o e-mail.",
              },
            ].map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-4 rounded-2xl border border-dashed border-border bg-secondary/45 p-3.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground/80">{item.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
                </div>
                <Switch checked={false} disabled aria-label={`${item.title} — em breve`} />
              </li>
            ))}
          </ul>

          <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <BellOff className="size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
            <span>Você continua recebendo apenas e-mails essenciais de confirmação e senha.</span>
          </p>
        </section>

        {/* Documentos e transparência (links reais) */}
        <section aria-labelledby="legal-docs-heading" className="sol-card p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-2xl bg-primary/10 text-[var(--sol-strong)]">
              <FileText className="size-4" strokeWidth={2.2} aria-hidden />
            </span>
            <div>
              <h2 id="legal-docs-heading" className="text-lg font-extrabold text-foreground">
                Transparência e documentos
              </h2>
              <p className="text-xs text-muted-foreground">
                Regras públicas e divulgação comercial do pescapromo.com.
              </p>
            </div>
          </div>

          <ul className="mt-5 space-y-2">
            {[
              {
                to: "/privacidade",
                label: "Política de privacidade",
                desc: "Como tratamos dados da conta e do navegador.",
              },
              {
                to: "/termos",
                label: "Termos de uso",
                desc: "Condições gerais de uso do site e da conta.",
              },
              {
                to: "/cookies",
                label: "Política de cookies",
                desc: "Explicação completa das categorias de cookies.",
              },
              {
                to: "/afiliados",
                label: "Divulgação de afiliados",
                desc: "Como o Clube se mantém com links comissionados.",
              },
            ].map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-border bg-secondary/40 px-4 py-3 transition-colors hover:border-primary/40 hover:bg-secondary/80"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <AccountConfirmDialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Limpar preferências locais deste navegador?"
        description="Remove metas de preço, cupons salvos, listas personalizadas e categorias de interesse salvas neste dispositivo. Seus favoritos e histórico da conta permanecem intactos."
        confirmLabel="Limpar dados locais"
        onConfirm={() => {
          onResetLocalTools();
          setConfirmResetOpen(false);
          toast.success("Preferências locais do painel removidas deste navegador.");
        }}
      />
    </div>
  );
}

function WireframeActionRow({
  icon: Icon,
  label,
  hint,
}: {
  readonly icon: typeof Lock;
  readonly label: string;
  readonly hint: string;
}) {
  return (
    <button
      type="button"
      disabled
      aria-label={`${label} — em breve`}
      className="flex min-h-12 w-full cursor-not-allowed items-center justify-between gap-3 rounded-2xl border border-dashed border-border bg-secondary/45 px-3.5 py-2.5 text-left"
    >
      <span className="flex min-w-0 items-start gap-2.5">
        <Icon
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          strokeWidth={2}
          aria-hidden
        />
        <span className="min-w-0">
          <span className="block text-xs font-bold text-foreground/75">{label}</span>
          <span className="block text-[0.7rem] text-muted-foreground">{hint}</span>
        </span>
      </span>
      <span className="shrink-0 rounded-full border border-border bg-card px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.08em] text-muted-foreground">
        Em breve
      </span>
    </button>
  );
}
