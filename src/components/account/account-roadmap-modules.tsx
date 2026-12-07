import { useState } from "react";
import {
  CalendarCheck,
  Check,
  Copy,
  Gift,
  Info,
  Share2,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { SITE_URL } from "@/config/site";
import type { PlannedAccountSectionId } from "@/domain/account-dashboard";

export interface AccountRoadmapModuleProps {
  readonly module: PlannedAccountSectionId;
}

/**
 * Módulos que dependem de backend dedicado e aprovação de regras (Carteira/Créditos
 * e Programa de Indicações). Mantêm total verdade operacional: zero saldo simulado
 * e zero promessa de recompensa; em Indicações, o compartilhamento simples do site
 * já funciona.
 */
export function AccountRoadmapModule({ module }: AccountRoadmapModuleProps) {
  if (module === "clube") return <ClubWalletWireframe />;
  return <ReferralsWireframe />;
}

function PlannedStatusBanner({
  eyebrow,
  title,
  description,
  note,
}: {
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
  readonly note: string;
}) {
  return (
    <div className="sol-card p-5 sm:p-7">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[var(--sol-strong)]">
          <Sparkles className="size-3.5" strokeWidth={2.2} aria-hidden />
          {eyebrow}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-foreground">
          Em breve · Aguardando ativação
        </span>
      </div>

      <h2 className="mt-3 text-2xl font-extrabold text-foreground">{title}</h2>
      <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>

      <p
        role="note"
        className="mt-5 flex items-start gap-2.5 rounded-2xl border border-border bg-secondary/75 p-4 text-xs leading-relaxed text-foreground/85"
      >
        <Info
          className="mt-0.5 size-4 shrink-0 text-[var(--sol-strong)]"
          strokeWidth={2}
          aria-hidden
        />
        <span>{note}</span>
      </p>
    </div>
  );
}

function WireframeButton({
  icon: Icon,
  label,
}: {
  readonly icon: typeof Wallet;
  readonly label: string;
}) {
  return (
    <button
      type="button"
      disabled
      aria-label={`${label} — em breve`}
      className="inline-flex min-h-11 cursor-not-allowed items-center justify-center gap-2 rounded-full border border-dashed border-border bg-secondary/65 px-4 text-xs font-semibold text-foreground/70 sm:text-sm"
    >
      <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden />
      <span>{label}</span>
      <span className="rounded-full bg-card px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.08em] text-muted-foreground">
        Em breve
      </span>
    </button>
  );
}

function ClubWalletWireframe() {
  return (
    <div className="space-y-6">
      <PlannedStatusBanner
        eyebrow="Carteira e check-in"
        title="Seus créditos e benefícios do Clube."
        description="Estrutura planejada para acompanhar saldo confirmado, check-in periódico, missões e histórico de movimentações."
        note="A carteira de créditos, o check-in e o desbloqueio de benefícios dependem de ledger e validação no servidor. Nenhum saldo é exibido, contabilizado ou debitado neste momento."
      />

      <section
        aria-labelledby="wire-wallet-heading"
        className="sol-card overflow-hidden p-5 sm:p-7"
      >
        <div className="rounded-[1.75rem] bg-ink p-6 text-white sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-white">
                <Wallet className="size-3.5" aria-hidden />
                Carteira · Inativa
              </span>
              <h3 id="wire-wallet-heading" className="mt-3 text-lg font-bold text-white/90">
                Seus créditos
              </h3>
              <p className="mt-1 text-3xl font-extrabold tracking-tight text-white">
                — <span className="text-sm font-semibold text-white/80">Ainda não disponível</span>
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled
                aria-label="Fazer check-in — em breve"
                className="inline-flex min-h-11 cursor-not-allowed items-center gap-2 rounded-full border border-dashed border-white/35 bg-white/10 px-4 text-xs font-semibold text-white/85"
              >
                <CalendarCheck className="size-4 shrink-0" aria-hidden />
                Fazer check-in · Em breve
              </button>
              <button
                type="button"
                disabled
                aria-label="Desbloquear benefício — em breve"
                className="inline-flex min-h-11 cursor-not-allowed items-center gap-2 rounded-full border border-dashed border-white/35 bg-white/10 px-4 text-xs font-semibold text-white/85"
              >
                <Gift className="size-4 shrink-0" aria-hidden />
                Benefícios · Em breve
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: CalendarCheck,
              title: "Check-in periódico",
              text: "Validação registrada no servidor quando o programa de participação for aprovado.",
              action: "Fazer check-in",
            },
            {
              icon: Sparkles,
              title: "Missões do Clube",
              text: "Pequenas ações com regras transparentes e confirmação oficial.",
              action: "Ver missões",
            },
            {
              icon: Gift,
              title: "Benefícios disponíveis",
              text: "Nenhum benefício ativo no momento. Créditos não equivalem a dinheiro ou saque.",
              action: "Ver benefícios",
            },
          ].map((card) => (
            <article
              key={card.title}
              className="flex flex-col justify-between rounded-[1.5rem] border border-dashed border-border bg-secondary/45 p-4"
            >
              <div>
                <span className="grid size-10 place-items-center rounded-2xl bg-card text-[var(--sol-strong)]">
                  <card.icon className="size-4" strokeWidth={2.2} aria-hidden />
                </span>
                <h4 className="mt-3 text-base font-extrabold text-foreground">{card.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{card.text}</p>
              </div>
              <div className="mt-4">
                <WireframeButton icon={card.icon} label={card.action} />
              </div>
            </article>
          ))}
        </div>

        <div className="mt-6 rounded-[1.5rem] border border-border bg-secondary/50 p-5">
          <h4 className="text-sm font-extrabold text-foreground">Histórico de movimentações</h4>
          <p className="mt-1 text-xs text-muted-foreground">
            Nenhuma movimentação registrada. Quando a carteira estiver ativa, cada evento confirmado
            aparecerá listado aqui.
          </p>
        </div>
      </section>
    </div>
  );
}

function ReferralsWireframe() {
  const [copied, setCopied] = useState(false);

  function getPublicShareUrl(): string {
    if (typeof window !== "undefined" && window.location?.origin) {
      return window.location.origin;
    }
    return SITE_URL;
  }

  async function handleCopyPublicSite() {
    const url = getPublicShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link público do Tô Liso copiado.");
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Não conseguimos copiar o link. Copie o endereço direto do navegador.");
    }
  }

  async function handleShareSite() {
    const url = getPublicShareUrl();
    const text = `Antes de pagar caro, passa no Tô Liso: ${url}`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Tô Liso", text, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Mensagem de compartilhamento copiada.");
    } catch {
      toast.error("Não conseguimos compartilhar agora. Tente copiar o link público.");
    }
  }

  return (
    <div className="space-y-6">
      <PlannedStatusBanner
        eyebrow="Indicações"
        title="Amigo que é amigo compartilha desconto."
        description="O programa de indicações ainda não está disponível. Você já pode compartilhar o site livremente abaixo."
        note="Cliques isolados não geram recompensa. Nenhum link de indicação premiado ou código pessoal está ativo neste momento."
      />

      <section aria-labelledby="share-site-heading" className="sol-card p-5 sm:p-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-[var(--sol-strong)]">
          Disponível agora
        </span>
        <h3 id="share-site-heading" className="mt-2.5 text-xl font-extrabold text-foreground">
          Compartilhar o Tô Liso
        </h3>
        <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Chama aquele amigo que também adora pagar menos. Este é um compartilhamento simples do
          endereço público do site, sem promessa de recompensa.
        </p>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <button type="button" onClick={() => void handleShareSite()} className="sol-pill text-sm">
            <Share2 className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
            Compartilhar o site
          </button>
          <button
            type="button"
            onClick={() => void handleCopyPublicSite()}
            className="sol-pill-ghost text-sm"
          >
            {copied ? (
              <Check className="size-4 shrink-0 text-[oklch(0.45_0.14_158)]" aria-hidden />
            ) : (
              <Copy className="size-4 shrink-0" aria-hidden />
            )}
            {copied ? "Link copiado" : "Copiar link do site"}
          </button>
        </div>
      </section>

      <section aria-labelledby="wire-referral-program" className="sol-card p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 id="wire-referral-program" className="text-lg font-extrabold text-foreground">
              Programa de convites do Clube
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Prévia estrutural do acompanhamento de indicações.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <WireframeButton icon={Users} label="Gerar link de convite" />
            <WireframeButton icon={Copy} label="Copiar meu link" />
          </div>
        </div>

        <div className="mt-5 grid gap-3.5 sm:grid-cols-3">
          {[
            { label: "Convites enviados", value: "—" },
            { label: "Aguardando validação", value: "—" },
            { label: "Indicações aprovadas", value: "—" },
          ].map((metric) => (
            <div
              key={metric.label}
              className="rounded-2xl border border-dashed border-border bg-secondary/45 p-4"
            >
              <p className="text-xs font-semibold text-muted-foreground">{metric.label}</p>
              <p className="mt-1 text-2xl font-extrabold text-foreground/65">{metric.value}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
