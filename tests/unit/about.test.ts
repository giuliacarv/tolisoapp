import { describe, expect, it } from "vitest";

import { ABOUT_COPY } from "@/data/about";

describe("ABOUT_COPY (contrato editorial de /sobre-nos)", () => {
  it("preserva headline, título do manifesto e assinatura aprovados", () => {
    expect(ABOUT_COPY.h1).toBe("Nascemos porque pagar caro já deu.");
    expect(ABOUT_COPY.manifestoTitle).toBe("A vida já é cara demais.");
    expect(ABOUT_COPY.signature).toBe("Todo mundo fica liso. Só não precisa pagar caro.");
  });

  it("expõe as três dores do manifesto com identificadores únicos", () => {
    expect(ABOUT_COPY.frustrations).toHaveLength(3);
    const ids = ABOUT_COPY.frustrations.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of ABOUT_COPY.frustrations) {
      expect(item.text.trim().length).toBeGreaterThan(0);
    }
  });

  it("usa as duas variantes de verdade operacional sem alegar comunidade ou curadoria ativas", () => {
    const pillarTexts = ABOUT_COPY.proposalPillars.map((pillar) => pillar.text);
    expect(pillarTexts).toEqual([
      "Estamos construindo uma comunidade de pessoas de verdade, procurando oportunidades para outras pessoas de verdade.",
      "Nossa proposta é garimpar ofertas, encontrar cupons, analisar condições e compartilhar achados para que você tenha mais informação na hora de comprar.",
    ]);

    const allText = [
      ABOUT_COPY.eyebrow,
      ABOUT_COPY.h1,
      ABOUT_COPY.tagline,
      ABOUT_COPY.manifestoTitle,
      ABOUT_COPY.openingParagraph,
      ...ABOUT_COPY.frustrations.map((item) => item.text),
      ABOUT_COPY.originLead,
      ABOUT_COPY.originBody,
      ...pillarTexts,
      ABOUT_COPY.philosophyHeadline,
      ABOUT_COPY.philosophyLead,
      ...ABOUT_COPY.philosophyParagraphs,
      ABOUT_COPY.signature,
      ABOUT_COPY.brandLine,
      ABOUT_COPY.seoDescription,
    ].join(" ");

    expect(allText).not.toMatch(/Somos uma comunidade/i);
    expect(allText).not.toMatch(/Garimpamos ofertas, encontramos cupons/i);
    expect(allText).not.toMatch(/demonstração|demonstrativ|pré-lançamento|prévia|EconomizAI/i);
  });

  it("aponta os CTAs aprovados para destinos internos reais", () => {
    expect(ABOUT_COPY.primaryCta).toEqual({
      label: "Encontrar meu próximo achado",
      to: "/ofertas",
    });
    expect(ABOUT_COPY.secondaryCta).toEqual({
      label: "Conhecer o Clube",
      to: "/como-funciona",
    });
  });
});
