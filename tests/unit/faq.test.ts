import { describe, expect, it } from "vitest";

import { describeCouponCreditRule, describeProductCreditRule } from "@/config/business-rules";
import { FAQ_CATEGORIES, FAQ_CATEGORY_META, FAQ_ENTRIES } from "@/data/faq";
import {
  buildFaqStructuredData,
  countFaqByCategory,
  filterFaqEntries,
  parseFaqCategory,
  splitHighlightSegments,
} from "@/domain/faq/faq-filters";

describe("catálogo FAQ (src/data/faq.ts)", () => {
  it("usa identificadores únicos e seguros para âncoras de URL", () => {
    const ids = FAQ_ENTRIES.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it("cobre todas as categorias declaradas e mantém metadados completos", () => {
    for (const category of FAQ_CATEGORIES) {
      expect(FAQ_CATEGORY_META[category]).toBeDefined();
      expect(FAQ_CATEGORY_META[category].summary.trim().length).toBeGreaterThan(0);
      expect(FAQ_ENTRIES.some((entry) => entry.category === category)).toBe(true);
    }
  });

  it("mantém textos de créditos alinhados às regras centrais e sem compra ativa", () => {
    const howCreditsWork = FAQ_ENTRIES.find((entry) => entry.id === "creditos-como-funcionam");
    const buyCredits = FAQ_ENTRIES.find((entry) => entry.id === "creditos-comprar");

    expect(howCreditsWork?.answer).toContain(describeProductCreditRule("low").sentence);
    expect(howCreditsWork?.answer).toContain(describeProductCreditRule("high").sentence);
    expect(howCreditsWork?.answer).toContain(describeCouponCreditRule().sentence);
    expect(buyCredits?.answer).toMatch(/não|em breve/i);
  });

  it("expõe perguntas em destaque para o bloco de dúvidas rápidas", () => {
    const featured = FAQ_ENTRIES.filter((entry) => entry.featured);
    expect(featured.length).toBeGreaterThanOrEqual(3);
    for (const entry of featured) {
      expect(entry.quickSummary?.trim().length).toBeGreaterThan(0);
    }
  });
});

describe("domínio de busca e destaque do FAQ", () => {
  it("encontra respostas com múltiplos termos fora de ordem e sem acento", () => {
    const results = filterFaqEntries(FAQ_ENTRIES, { term: "garantia entrega" });
    expect(results.some((entry) => entry.id === "compras-entrega")).toBe(true);
  });

  it("encontra respostas por sinônimos e palavras-chave cotidianas", () => {
    expect(filterFaqEntries(FAQ_ENTRIES, { term: "reembolso" })[0]?.id).toBe("compras-entrega");
    expect(
      filterFaqEntries(FAQ_ENTRIES, { term: "lgpd" }).some((e) => e.id === "conta-excluir"),
    ).toBe(true);
  });

  it("prioriza correspondência no título em relação a menção secundária", () => {
    const results = filterFaqEntries(FAQ_ENTRIES, { term: "afiliado" });
    expect(results[0]?.id).toBe("privacidade-afiliado");
  });

  it("combina filtro de categoria e busca textual com contagem consistente", () => {
    const term = "cupom";
    const counts = countFaqByCategory(FAQ_ENTRIES, FAQ_CATEGORIES, term);
    const totalFromCounts = Object.values(counts).reduce((sum, count) => sum + count, 0);
    const allForTerm = filterFaqEntries(FAQ_ENTRIES, { term });

    expect(totalFromCounts).toBe(allForTerm.length);
    const onlyCoupons = filterFaqEntries(FAQ_ENTRIES, { term, category: "Cupons" });
    expect(onlyCoupons.length).toBe(counts.Cupons);
    expect(onlyCoupons.every((entry) => entry.category === "Cupons")).toBe(true);
  });

  it("destaca termos preservando acentuação e reconstruindo o texto original", () => {
    const text = "Como funcionam os créditos e o preço na loja?";
    const segments = splitHighlightSegments(text, "credito preco");

    expect(segments.map((segment) => segment.text).join("")).toBe(text);
    const highlighted = segments
      .filter((segment) => segment.highlighted)
      .map((segment) => segment.text);
    expect(highlighted).toEqual(["crédito", "preço"]);
  });

  it("valida categorias da URL e descarta entradas inválidas", () => {
    expect(parseFaqCategory("creditos", FAQ_CATEGORIES)).toBe("Créditos");
    expect(parseFaqCategory("PRIVACIDADE E SEGURANCA", FAQ_CATEGORIES)).toBe(
      "Privacidade e segurança",
    );
    expect(parseFaqCategory("inexistente", FAQ_CATEGORIES)).toBeNull();
    expect(parseFaqCategory(123, FAQ_CATEGORIES)).toBeNull();
  });

  it("gera grafo JSON-LD com FAQPage e BreadcrumbList escapando caracteres especiais", () => {
    const raw = buildFaqStructuredData(
      [
        {
          id: "teste",
          category: "Conta",
          question: "Teste <script> & >?",
          answer: "Resposta segura.",
          highlights: ["Detalhe extra."],
        },
      ],
      "https://pescaoferta.com",
    );

    expect(raw).not.toContain("<script>");
    expect(raw).not.toContain("&");
    const parsed = JSON.parse(raw) as {
      "@graph": Array<{
        "@type": string;
        mainEntity?: Array<{ name: string; acceptedAnswer: { text: string } }>;
        itemListElement?: Array<{ name: string; item: string }>;
      }>;
    };
    const types = parsed["@graph"].map((node) => node["@type"]);
    expect(types).toEqual(["FAQPage", "BreadcrumbList"]);

    const faqNode = parsed["@graph"][0];
    expect(faqNode?.mainEntity).toHaveLength(1);
    expect(faqNode?.mainEntity?.[0]?.acceptedAnswer.text).toBe("Resposta segura. Detalhe extra.");

    const breadcrumbNode = parsed["@graph"][1];
    expect(breadcrumbNode?.itemListElement?.map((item) => item.item)).toEqual([
      "https://pescaoferta.com/",
      "https://pescaoferta.com/ajuda",
    ]);
  });
});
