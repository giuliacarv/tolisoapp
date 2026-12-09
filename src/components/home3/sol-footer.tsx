import { Link } from "@tanstack/react-router";
import { ChevronDown, Instagram, MessageCircle } from "lucide-react";

import { brand } from "@/components/brand/assets";
import { CREDIT_QUEST_REWARDS } from "@/config/business-rules";
import { INSTAGRAM_URL, WHATSAPP_GROUP_URL } from "@/config/site";
import { NEWSLETTER_ENABLED } from "@/domain/newsletter";

type FooterLink = { label: string; to?: string; href?: string };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Explorar",
    links: [
      { label: "Ofertas", to: "/ofertas" },
      { label: "Cupons", to: "/cupons" },
      { label: "Categorias", to: "/categorias" },
    ],
  },
  {
    title: "O clube",
    links: [
      { label: "Como funciona", to: "/como-funciona" },
      { label: "Como ganhar créditos", to: "/minha-conta" },
      ...(WHATSAPP_GROUP_URL ? [{ label: "Grupo do WhatsApp", href: WHATSAPP_GROUP_URL }] : []),
      ...(NEWSLETTER_ENABLED ? [{ label: "Newsletter", to: "/newsletter" }] : []),
    ],
  },
  {
    title: "Ajuda",
    links: [
      { label: "Central de ajuda", to: "/ajuda" },
      { label: "Fale com a gente", to: "/contato" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Termos de uso", to: "/termos" },
      { label: "Política de privacidade", to: "/privacidade" },
      { label: "Política de cookies", to: "/cookies" },
      { label: "Aviso de afiliados", to: "/afiliados" },
    ],
  },
];

const SOCIAL = [
  { label: "Instagram", href: INSTAGRAM_URL, Icon: Instagram },
  { label: "WhatsApp", href: WHATSAPP_GROUP_URL, Icon: MessageCircle },
];

function ColumnLink({ link }: { link: FooterLink }) {
  const className = "inline-flex min-h-11 items-center lg:min-h-0 lg:py-0.5";
  return link.to ? (
    <Link to={link.to} className={className}>
      {link.label}
    </Link>
  ) : (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={className}>
      {link.label}
    </a>
  );
}

/** Rodapé verde: quatro colunas no desktop, sanfona no celular (Ajuda aberta). */
export function SolFooter() {
  return (
    <footer className="tl relative mx-3 mb-3 mt-7 overflow-hidden rounded-[30px] bg-[var(--brand)] text-[var(--on-brand)] lg:rounded-[40px]">
      <div className="flex flex-col gap-[18px] px-5 pb-[22px] pt-[26px] lg:mx-auto lg:w-full lg:max-w-[1280px] lg:gap-10 lg:px-[68px] lg:pb-8 lg:pt-16">
        <img
          src={brand.logoNegativo}
          alt="tô liso."
          className="h-[46px] w-auto self-start lg:hidden"
        />
        <div className="flex flex-col gap-[18px] lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <p className="disp m-0 text-[28px] leading-[0.95] lg:max-w-[9ch] lg:text-[72px] lg:leading-[0.92]">
            Todo mundo fica liso. Só não precisa pagar caro.
          </p>
          {WHATSAPP_GROUP_URL ? (
            <div className="flex flex-col gap-2.5 rounded-[22px] bg-[var(--brand-deep)] p-4 lg:w-[420px] lg:p-6">
              <strong className="text-base">Achados do dia no seu WhatsApp</strong>
              <span className="text-[13px]">
                Entre no grupo e ganhe +{CREDIT_QUEST_REWARDS.whatsapp} créditos.
              </span>
              <a
                className="tl-btn tl-btn--pop self-stretch lg:self-start"
                href={WHATSAPP_GROUP_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="size-4" aria-hidden /> Entrar no grupo
              </a>
            </div>
          ) : null}
        </div>

        <div className="lg:hidden">
          {COLUMNS.map((column) => (
            <details
              key={column.title}
              open={column.title === "Ajuda"}
              className="group border-t border-[var(--brand-deep)] py-1.5"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-base font-bold">
                {column.title}
                <ChevronDown className="size-4 group-open:rotate-180" aria-hidden />
              </summary>
              <ul className="foot-col m-0 list-none !gap-0 p-0">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <ColumnLink link={link} />
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
        <div className="hidden grid-cols-4 gap-6 border-t border-[var(--brand-deep)] pt-9 lg:grid">
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title} className="foot-col">
              <h2 className="!font-semibold !tracking-normal">{column.title}</h2>
              <ul className="foot-col m-0 list-none p-0">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <ColumnLink link={link} />
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="relative hidden lg:block">
          <img src={brand.logoNegativo} alt="" className="w-full" />
          <img src={brand.seloInk} alt="" className="absolute -top-6 right-2 size-28 rotate-12" />
        </div>

        <div className="flex flex-col gap-3 lg:flex-row-reverse lg:items-center lg:justify-between">
          <div className="flex gap-2.5">
            {SOCIAL.filter((item) => item.href).map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="icon-btn !bg-[var(--brand-deep)] !text-[var(--on-brand)]"
              >
                <Icon className="size-5" aria-hidden />
              </a>
            ))}
          </div>
          <p className="m-0 text-xs">
            © {new Date().getFullYear()} pescapromo.com. Preços, estoque e condições são definidos
            pelas lojas.
          </p>
        </div>
      </div>
    </footer>
  );
}
