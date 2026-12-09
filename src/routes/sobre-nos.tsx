import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, Users } from "lucide-react";

import { brand } from "@/components/brand/assets";
import { SolPageShell } from "@/components/home3/shell";
import { SITE_NAME } from "@/config/site";
import { ABOUT_COPY } from "@/data/about";
import { buildPageHead, buildWebPageStructuredData } from "@/lib/seo";

const TITLE = `Sobre nós | Manifesto e Propósito da ${SITE_NAME}`;
const DESCRIPTION = ABOUT_COPY.seoDescription;
const STRUCTURED_DATA = buildWebPageStructuredData({
  type: "AboutPage",
  title: TITLE,
  description: DESCRIPTION,
  path: "/sobre-nos",
  breadcrumbs: [
    { name: "Início", path: "/" },
    { name: "Sobre nós", path: "/sobre-nos" },
  ],
});

export const Route = createFileRoute("/sobre-nos")({
  head: () =>
    buildPageHead({
      title: TITLE,
      description: DESCRIPTION,
      path: "/sobre-nos",
      ogType: "website",
    }),
  component: AboutPage,
});

const WRAP = "mx-auto w-full max-w-[1280px] px-4 lg:px-20";
const EYEBROW = "m-0 mb-3 text-sm font-semibold text-[var(--brand)]";

function BrandWordmark() {
  return (
    <>
      pescapromo
      <wbr />
      .com
    </>
  );
}

function AboutPage() {
  return (
    <SolPageShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: STRUCTURED_DATA }} />
      <div className="tl flex flex-col gap-12 pb-4 pt-6 lg:gap-20 lg:pt-14">
        <AboutHero />
        <ManifestoOpeningSection />
        <OriginSection />
        <PhilosophySection />
        <ClosingCtaSection />
      </div>
    </SolPageShell>
  );
}

function AboutHero() {
  return (
    <header className={`${WRAP} flex items-center justify-between gap-8`}>
      <div className="min-w-0">
        <p className={EYEBROW}>
          O clube <BrandWordmark />
        </p>
        <h1 className="disp m-0 max-w-[11ch] text-[40px] leading-[0.92] sm:text-[52px] lg:text-[96px]">
          {ABOUT_COPY.h1}
        </h1>
        <p className="m-0 mt-5 max-w-[44ch] text-base !leading-relaxed text-[var(--ink-soft)] lg:text-[21px]">
          {ABOUT_COPY.tagline}
        </p>
      </div>
      <img
        src={brand.selo}
        alt=""
        className="hidden size-44 shrink-0 rotate-[10deg] md:block lg:size-56"
      />
    </header>
  );
}

function ManifestoOpeningSection() {
  return (
    <section className={WRAP} aria-labelledby="manifesto-abertura">
      <div className="rounded-[28px] bg-[var(--surface)] p-6 sm:p-8 lg:rounded-[40px] lg:p-14">
        <h2
          id="manifesto-abertura"
          className="disp m-0 max-w-[14ch] text-[30px] leading-[0.95] sm:text-[36px] lg:text-[56px]"
        >
          {ABOUT_COPY.manifestoTitle}
        </h2>
        <p className="m-0 mt-5 max-w-[54ch] text-base !leading-relaxed text-[var(--ink-soft)] lg:mt-6 lg:text-[21px]">
          {ABOUT_COPY.openingParagraph}
        </p>

        <ol className="m-0 mt-7 grid list-none gap-3 p-0 md:grid-cols-3 lg:mt-10 lg:gap-4">
          {ABOUT_COPY.frustrations.map((item, index) => (
            <li
              key={item.id}
              className="flex flex-col gap-3 rounded-[22px] bg-[var(--tint)] p-5 lg:p-6"
            >
              <span
                aria-hidden
                className="disp grid size-9 place-items-center rounded-full bg-[var(--surface)] text-sm text-[var(--brand)]"
              >
                0{index + 1}
              </span>
              <p className="m-0 text-base font-semibold !leading-snug text-[var(--ink)] lg:text-lg">
                {item.text}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const PILLAR_ICONS = [Users, Search] as const;

function OriginSection() {
  return (
    <section className="px-3" aria-labelledby="origem-clube">
      <div className="relative overflow-hidden rounded-[30px] bg-[var(--ink)] py-10 text-[var(--surface)] lg:rounded-[40px] lg:py-20">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-10`}>
          <div className="flex min-w-0 flex-col gap-5 lg:col-span-8 lg:gap-6">
            <h2
              id="origem-clube"
              className="disp m-0 max-w-[15ch] text-[32px] leading-[0.94] sm:text-[40px] lg:text-[64px]"
            >
              Foi daí que nasceu o <BrandWordmark />.
            </h2>
            <p className="m-0 max-w-[54ch] text-pretty text-base !leading-relaxed text-[var(--surface)]/90 lg:text-[20px]">
              {ABOUT_COPY.originBody}
            </p>
            <div className="grid gap-4 pt-2 sm:grid-cols-2 lg:gap-5">
              {ABOUT_COPY.proposalPillars.map((pillar, index) => {
                const Icon = PILLAR_ICONS[index] ?? Search;
                const accent = index === 0 ? "text-[var(--pop)]" : "text-[var(--sky)]";
                return (
                  <div
                    key={pillar.id}
                    className="flex flex-col gap-3 rounded-[24px] bg-white/10 p-5 lg:p-6"
                  >
                    <Icon className={`size-6 shrink-0 ${accent}`} aria-hidden />
                    <p className="m-0 text-[15px] !leading-relaxed text-[var(--surface)] lg:text-base">
                      {pillar.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="hidden lg:col-span-4 lg:flex lg:justify-end">
            <img src={brand.lisoSacouNeg} alt="" className="size-60 xl:size-72" />
          </div>
        </div>
      </div>
    </section>
  );
}

function PhilosophySection() {
  return (
    <section className={WRAP} aria-labelledby="filosofia-clube">
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <div className="flex flex-col justify-between gap-5 rounded-[28px] bg-[var(--surface)] p-6 sm:p-8 lg:p-10">
          <h2
            id="filosofia-clube"
            className="disp m-0 max-w-[13ch] text-[30px] leading-[0.95] sm:text-[36px] lg:text-[48px]"
          >
            {ABOUT_COPY.philosophyHeadline}
          </h2>
          <p className="m-0 max-w-[38ch] text-base font-medium !leading-relaxed text-[var(--ink-soft)] lg:text-[20px]">
            {ABOUT_COPY.philosophyLead}
          </p>
        </div>

        <div className="flex flex-col justify-center gap-5 rounded-[28px] bg-[var(--tint)] p-6 sm:p-8 lg:p-10">
          <p className="m-0 text-base !leading-relaxed text-[var(--ink)] lg:text-[19px]">
            {ABOUT_COPY.philosophyParagraphs[0]}
          </p>
          <p className="m-0 border-t border-[var(--line)] pt-5 text-base !leading-relaxed text-[var(--ink-soft)] lg:text-[18px]">
            {ABOUT_COPY.philosophyParagraphs[1]}
          </p>
        </div>
      </div>
    </section>
  );
}

function ClosingCtaSection() {
  return (
    <section className="px-3" aria-labelledby="assinatura-clube">
      <div className="relative overflow-hidden rounded-[30px] bg-[var(--sky)] py-10 text-[var(--on-sky)] lg:rounded-[40px] lg:py-20">
        <div className={`${WRAP} lg:pr-80`}>
          <p className="m-0 mb-3 text-sm font-bold text-[var(--on-sky)]">
            <BrandWordmark /> — {ABOUT_COPY.tagline}
          </p>
          <h2
            id="assinatura-clube"
            className="disp m-0 max-w-[14ch] text-[34px] leading-[0.92] sm:text-[44px] lg:text-[72px]"
          >
            {ABOUT_COPY.signature}
          </h2>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to={ABOUT_COPY.primaryCta.to}
              className="tl-btn tl-btn--pop max-w-full !py-2.5 text-center !leading-tight"
            >
              {ABOUT_COPY.primaryCta.label}
            </Link>
            <Link
              to={ABOUT_COPY.secondaryCta.to}
              className="tl-btn tl-btn--ghost max-w-full !py-2.5 text-center !leading-tight"
            >
              {ABOUT_COPY.secondaryCta.label}
            </Link>
          </div>
        </div>
        <img
          src={brand.lisoAchado}
          alt=""
          className="pointer-events-none absolute -bottom-6 right-16 hidden size-64 lg:block xl:right-24 xl:size-72"
        />
      </div>
    </section>
  );
}
