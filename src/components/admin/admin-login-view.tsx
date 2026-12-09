import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  KeyRound,
  LoaderCircle,
  LogOut,
  Mail,
  Moon,
  ShieldAlert,
  Sparkles,
  Sun,
} from "lucide-react";

import {
  adminLoginCodeSchema,
  adminLoginEmailSchema,
  normalizeAdminEmail,
  type AdminLoginState,
} from "@/domain/admin/auth";
import { useAdminSignOut, useSwitchLocalPersona } from "@/hooks/use-admin-operations";
import { useAdminTheme } from "@/hooks/use-admin-theme";
import { useHydrated } from "@/hooks/use-hydrated";
import { accountErrorMessage } from "@/lib/account-feedback";
import { cn } from "@/lib/utils";
import { requestAdminLoginCode, verifyAdminLoginCode } from "@/services/admin-service";

interface AdminLoginViewProps {
  readonly loginState: AdminLoginState;
}

export function AdminLoginView({ loginState }: AdminLoginViewProps) {
  const hydrated = useHydrated();
  const { theme, toggleTheme } = useAdminTheme();
  const signOut = useAdminSignOut();
  const switchPersona = useSwitchLocalPersona();

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; token?: string }>({});

  const isBusy = !hydrated || pending || signOut.isPending || switchPersona.isPending;

  async function handleRequestCode(nextStepOnSuccess: boolean) {
    if (pending) return;
    setError("");
    setFeedback("");

    const parsed = adminLoginEmailSchema.safeParse(email);
    if (!parsed.success) {
      setFieldErrors({ email: parsed.error.issues[0]?.message ?? "Informe um e-mail válido." });
      return;
    }

    const normalized = parsed.data;
    setEmail(normalized);
    setFieldErrors({});
    setPending(true);
    try {
      const result = await requestAdminLoginCode({
        data: { email: normalized },
        signal: AbortSignal.timeout(30_000),
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setFeedback(result.message);
      if (nextStepOnSuccess) {
        setStep("code");
      }
    } catch (failure) {
      setError(
        accountErrorMessage(
          failure,
          "Não foi possível enviar o código de acesso. Tente novamente.",
        ),
      );
    } finally {
      setPending(false);
    }
  }

  async function handleVerifyCode() {
    if (pending) return;
    setError("");
    setFeedback("");

    const parsed = adminLoginCodeSchema.safeParse({ email, token });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: flat.email?.[0],
        token: flat.token?.[0],
      });
      return;
    }

    setEmail(parsed.data.email);
    setFieldErrors({});
    setPending(true);
    try {
      const result = await verifyAdminLoginCode({
        data: parsed.data,
        signal: AbortSignal.timeout(30_000),
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setToken("");
      window.location.assign(result.redirectTo);
    } catch (failure) {
      setError(
        accountErrorMessage(
          failure,
          "Não foi possível validar o código de acesso. Tente novamente.",
        ),
      );
    } finally {
      setPending(false);
    }
  }

  function handleAdvanceWithExistingCode() {
    setError("");
    setFeedback("");
    const parsed = adminLoginEmailSchema.safeParse(email);
    if (!parsed.success) {
      setFieldErrors({ email: parsed.error.issues[0]?.message ?? "Informe um e-mail válido." });
      return;
    }
    setEmail(parsed.data);
    setFieldErrors({});
    setStep("code");
  }

  async function handleSandboxOwnerLogin() {
    setError("");
    try {
      await switchPersona.mutateAsync("owner");
      window.location.assign("/admin");
    } catch (failure) {
      setError(
        accountErrorMessage(
          failure,
          "Não foi possível entrar no sandbox local de desenvolvimento.",
        ),
      );
    }
  }

  return (
    <div
      data-admin-theme={theme}
      className="theme-solaris admin-pro flex min-h-dvh flex-col bg-background text-foreground"
    >
      <a
        href="#admin-login-main"
        className="sr-only rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4 focus-visible:z-50"
      >
        Pular para o login administrativo
      </a>

      <main
        id="admin-login-main"
        tabIndex={-1}
        className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:py-12"
      >
        <div className="w-full max-w-[29rem] min-w-0">
          <div className="mb-6 flex items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex min-h-11 sm:min-h-10 items-center gap-2 rounded-full text-sm font-semibold text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
              <span>Voltar para a vitrine</span>
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
              aria-pressed={theme === "dark"}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {theme === "dark" ? (
                <Sun className="size-3.5" aria-hidden />
              ) : (
                <Moon className="size-3.5" aria-hidden />
              )}
              <span>{theme === "dark" ? "Claro" : "Escuro"}</span>
            </button>

            <span className="inline-flex items-center gap-2 text-sm font-semibold tracking-[-0.03em] text-foreground">
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink text-primary">
                <Sparkles className="size-3.5" strokeWidth={2.4} aria-hidden />
              </span>
              <span className="font-display font-bold tracking-[-0.055em]">pescapromo.com</span>
            </span>
          </div>

          <header className="mb-6">
            <span className="inline-flex w-fit items-center rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
              Acesso administrativo
            </span>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-foreground sm:text-4xl">
              Entrar no painel
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Informe o e-mail autorizado para receber um código de acesso por e-mail — sem senha.
            </p>
          </header>

          <section className="rounded-lg border border-border bg-card p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-7">
            {!loginState.configured ? (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-border bg-secondary/60 p-4 text-left"
              >
                <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <ShieldAlert className="size-4 shrink-0 text-[var(--sol-strong)]" aria-hidden />
                  <span>
                    {loginState.localSandbox
                      ? "Ambiente local de desenvolvimento (sem Supabase)."
                      : "Autenticação administrativa não configurada."}
                  </span>
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {loginState.localSandbox
                    ? "O envio de código por e-mail exige conexão com o Supabase. Para testes locais, use a opção de sandbox abaixo."
                    : "Configure a URL e a chave pública do Supabase neste ambiente para enviar códigos de acesso por e-mail."}
                </p>
              </div>
            ) : null}

            {loginState.authenticated && !loginState.authorized ? (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-destructive/25 bg-destructive/5 p-4 text-left"
              >
                <p className="text-sm font-semibold text-destructive">
                  A conta conectada atualmente não possui permissão administrativa.
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Encerre a sessão atual antes de entrar com o e-mail autorizado.
                </p>
                <button
                  type="button"
                  disabled={!hydrated || signOut.isPending}
                  aria-busy={signOut.isPending}
                  onClick={() => signOut.mutate()}
                  className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/70 disabled:opacity-60"
                >
                  <LogOut className="size-3.5" aria-hidden />
                  {signOut.isPending ? "Saindo…" : "Sair da conta atual"}
                </button>
              </div>
            ) : null}

            <form
              method="post"
              noValidate
              className="space-y-5"
              aria-busy={isBusy}
              onSubmit={(event) => {
                event.preventDefault();
                if (step === "email") {
                  void handleRequestCode(true);
                } else {
                  void handleVerifyCode();
                }
              }}
            >
              {!hydrated ? (
                <p role="status" className="text-xs font-medium text-muted-foreground">
                  Preparando formulário seguro…
                </p>
              ) : null}
              <noscript>
                <p className="rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-xs font-medium text-destructive">
                  Ative o JavaScript para entrar no painel com segurança.
                </p>
              </noscript>

              {error ? (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/25 bg-destructive/5 p-3.5 text-sm font-medium text-destructive"
                >
                  {error}
                </p>
              ) : null}

              {feedback ? (
                <p
                  role="status"
                  aria-live="polite"
                  className="rounded-lg border border-primary/25 bg-[var(--sol-soft)] p-3.5 text-sm font-medium text-foreground"
                >
                  {feedback}
                </p>
              ) : null}

              <fieldset disabled={isBusy} className="min-w-0 space-y-5">
                {step === "email" ? (
                  <>
                    <div>
                      <label
                        htmlFor="admin-login-email"
                        className="block text-sm font-semibold text-foreground"
                      >
                        E-mail
                      </label>
                      <input
                        id="admin-login-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        placeholder="seu-email@dominio.com"
                        maxLength={255}
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          if (fieldErrors.email) setFieldErrors({});
                        }}
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={
                          fieldErrors.email ? "admin-login-email-error" : "admin-login-email-help"
                        }
                        className={cn(
                          "mt-2 h-12 min-h-12 w-full rounded-lg border border-input bg-background px-3.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 aria-invalid:border-destructive",
                        )}
                      />
                      <p
                        id="admin-login-email-help"
                        className="mt-2 text-xs leading-relaxed text-muted-foreground"
                      >
                        Enviaremos um código numérico temporário para liberar sua sessão.
                      </p>
                      {fieldErrors.email ? (
                        <p
                          id="admin-login-email-error"
                          role="alert"
                          className="mt-2 text-sm font-medium text-destructive"
                        >
                          {fieldErrors.email}
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-2.5">
                      <button
                        type="submit"
                        className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--sol-strong)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait disabled:opacity-60"
                      >
                        {pending ? (
                          <LoaderCircle className="size-4 animate-spin" aria-hidden />
                        ) : (
                          <Mail className="size-4" aria-hidden />
                        )}
                        <span>{pending ? "Enviando código…" : "Enviar código de acesso"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleAdvanceWithExistingCode}
                        className="inline-flex min-h-11 sm:min-h-10 w-full items-center justify-center rounded-lg border border-border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/70 disabled:opacity-60"
                      >
                        Já tenho um código de acesso
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background px-3.5 py-2.5 text-xs">
                      <div className="min-w-0">
                        <span className="block font-semibold text-muted-foreground">
                          E-mail selecionado
                        </span>
                        <span className="block truncate font-semibold text-foreground">
                          {normalizeAdminEmail(email)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setStep("email");
                          setToken("");
                          setError("");
                          setFeedback("");
                          setFieldErrors({});
                        }}
                        className="min-h-9 shrink-0 rounded-lg px-2.5 text-xs font-semibold text-primary hover:bg-secondary"
                      >
                        Alterar e-mail
                      </button>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-login-code"
                        className="block text-sm font-semibold text-foreground"
                      >
                        Código de acesso
                      </label>
                      <input
                        id="admin-login-code"
                        name="token"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        placeholder="000000"
                        maxLength={8}
                        value={token}
                        onChange={(event) => {
                          setToken(event.target.value);
                          if (fieldErrors.token)
                            setFieldErrors((prev) => ({ ...prev, token: undefined }));
                        }}
                        aria-invalid={Boolean(fieldErrors.token)}
                        aria-describedby={
                          fieldErrors.token ? "admin-login-code-error" : "admin-login-code-help"
                        }
                        className="mt-2 h-12 min-h-12 w-full rounded-lg border border-input bg-background px-3.5 font-mono text-base tracking-[0.2em] text-foreground placeholder:tracking-normal placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 aria-invalid:border-destructive"
                      />
                      <p
                        id="admin-login-code-help"
                        className="mt-2 text-xs leading-relaxed text-muted-foreground"
                      >
                        Digite o código recebido no e-mail para acessar a página inicial do painel.
                      </p>
                      {fieldErrors.token ? (
                        <p
                          id="admin-login-code-error"
                          role="alert"
                          className="mt-2 text-sm font-medium text-destructive"
                        >
                          {fieldErrors.token}
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-2.5">
                      <button
                        type="submit"
                        className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--sol-strong)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait disabled:opacity-60"
                      >
                        {pending ? (
                          <LoaderCircle className="size-4 animate-spin" aria-hidden />
                        ) : (
                          <KeyRound className="size-4" aria-hidden />
                        )}
                        <span>{pending ? "Verificando código…" : "Entrar no painel"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleRequestCode(false)}
                        className="inline-flex min-h-11 sm:min-h-10 w-full items-center justify-center rounded-lg border border-border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/70 disabled:opacity-60"
                      >
                        Reenviar código
                      </button>
                    </div>
                  </>
                )}
              </fieldset>
            </form>

            {loginState.localSandbox ? (
              <div className="mt-6 border-t border-border pt-4">
                <p className="text-xs font-semibold text-muted-foreground">
                  Sandbox local de desenvolvimento
                </p>
                <button
                  type="button"
                  disabled={!hydrated || switchPersona.isPending}
                  onClick={() => void handleSandboxOwnerLogin()}
                  className="mt-2.5 inline-flex min-h-9 items-center justify-center rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-95 disabled:opacity-60"
                >
                  {switchPersona.isPending ? "Entrando…" : "Entrar como Gestora (Owner)"}
                </button>
              </div>
            ) : null}
          </section>
        </div>
      </main>
    </div>
  );
}
