import { Link } from "@tanstack/react-router";
import { ArrowUp, Check, ExternalLink, MessageCircle, ShieldCheck, Store } from "lucide-react";

import { Shell } from "@/components/home3/shell";
import { CREDIT_QUEST_REWARDS } from "@/config/business-rules";
import { WHATSAPP_GROUP_URL } from "@/config/site";
import { FAQ_SCOPE_COMPARE } from "@/data/faq";

/**
 * Quadro comparativo de responsabilidades + faixa final honesta sobre o estado
 * atual do canal de atendimento (preserva a verdade operacional).
 */
export function FaqClosingSections() {
  return (
    <>
      {/* Quadro rápido: quem faz o quê */}
      <section className="tl pt-10 lg:pt-16" aria-labelledby="faq-quem-faz">
        <Shell className="!px-3 lg:!px-0">
          <div className="flex flex-wrap items-end justify-between gap-4 px-1 lg:px-0">
            <div>
              <p className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">
                Sem letras miúdas
              </p>
              <h2
                id="faq-quem-faz"
                className="disp m-0 mt-1 text-[28px] leading-[0.95] sm:text-[38px] lg:text-[46px]"
              >
                Na dúvida sobre quem faz o quê?
              </h2>
            </div>
            <Link to="/como-funciona" className="tl-btn tl-btn--ghost tl-btn--sm !min-h-11">
              Ver página Como funciona
            </Link>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2 lg:gap-5">
            <div className="rounded-[28px] bg-[var(--surface)] p-5 shadow-[inset_0_0_0_1.5px_var(--line)] sm:p-7">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-[16px] bg-[var(--pop)] text-[var(--on-pop)]">
                  <ShieldCheck className="size-5" strokeWidth={2.2} aria-hidden />
                </span>
                <h3 className="disp m-0 text-[22px] leading-tight sm:text-[26px]">
                  No pescapromo
                  <wbr />
                  .com
                </h3>
              </div>
              <ul className="m-0 mt-5 flex list-none flex-col gap-3 p-0">
                {FAQ_SCOPE_COMPARE.here.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--ink)] sm:text-[15px]"
                  >
                    <Check
                      className="mt-0.5 size-5 shrink-0 text-[var(--brand)]"
                      strokeWidth={2.4}
                      aria-hidden
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[28px] bg-[var(--ink)] p-5 text-[var(--surface)] sm:p-7">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-[16px] bg-[var(--sky)] text-[var(--on-sky)]">
                  <Store className="size-5" strokeWidth={2.2} aria-hidden />
                </span>
                <h3 className="disp m-0 text-[22px] leading-tight text-[var(--surface)] sm:text-[26px]">
                  Na loja responsável
                </h3>
              </div>
              <ul className="m-0 mt-5 flex list-none flex-col gap-3 p-0">
                {FAQ_SCOPE_COMPARE.store.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--surface)] sm:text-[15px]"
                  >
                    <ExternalLink
                      className="mt-0.5 size-5 shrink-0 text-[var(--pop)]"
                      strokeWidth={2.2}
                      aria-hidden
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Shell>
      </section>

      {/* Faixa de encerramento: verdade operacional sobre atendimento */}
      <section className="tl pb-4 pt-8 lg:pt-14" aria-labelledby="faq-status-atendimento">
        <Shell className="!px-3 lg:!px-0">
          <div className="relative overflow-hidden rounded-[30px] bg-[var(--ink)] p-6 text-[var(--surface)] sm:p-8 lg:rounded-[40px] lg:p-12">
            <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
              <div className="min-w-0 max-w-2xl">
                <span className="inline-flex rounded-full bg-[var(--brand)] px-3 py-1 text-xs font-bold text-[var(--on-brand)]">
                  Atendimento
                </span>
                <h2
                  id="faq-status-atendimento"
                  className="disp m-0 mt-3 text-[28px] leading-[0.95] text-[var(--surface)] sm:text-[38px] lg:text-[46px]"
                >
                  Nosso atendimento ainda não está disponível por aqui.
                </h2>
                <p className="m-0 mt-3 max-w-[54ch] text-sm leading-relaxed text-[var(--tint)] sm:text-base">
                  Enquanto preparamos o canal de atendimento, consulte as perguntas frequentes ou
                  navegue pelas páginas de transparência do pescapromo.com.
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-3">
                <a href="#perguntas-frequentes" className="tl-btn tl-btn--pop">
                  <ArrowUp className="size-4 shrink-0" aria-hidden />
                  Ver perguntas frequentes
                </a>
                <Link to="/ofertas" className="tl-btn !bg-[var(--brand)] !text-[var(--on-brand)]">
                  Explorar ofertas
                </Link>
              </div>
            </div>

            {WHATSAPP_GROUP_URL ? (
              <div className="relative z-10 mt-6 flex flex-col gap-3 rounded-[22px] bg-[var(--brand-deep)] p-4 text-[var(--on-brand)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="min-w-0">
                  <strong className="block text-sm sm:text-base">
                    Achados do dia no grupo oficial do WhatsApp
                  </strong>
                  <span className="block text-xs text-[var(--on-brand)] sm:text-sm">
                    Entre pelo link oficial e ganhe +{CREDIT_QUEST_REWARDS.whatsapp} créditos na sua
                    conta.
                  </span>
                </div>
                <a
                  href={WHATSAPP_GROUP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tl-btn tl-btn--quiet tl-btn--sm shrink-0 !min-h-11"
                >
                  <MessageCircle className="size-4 shrink-0" aria-hidden />
                  Entrar no grupo
                </a>
              </div>
            ) : null}
          </div>
        </Shell>
      </section>
    </>
  );
}
