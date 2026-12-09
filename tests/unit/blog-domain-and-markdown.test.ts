import { describe, expect, it } from "vitest";

import {
  countBlogWords,
  estimateReadingTimeMinutes,
  evaluateBlogPostPublishReadiness,
  extractBlogHeadings,
  filterAndSortPublicBlogPosts,
  findRelatedBlogPosts,
  isSafeBlogLinkUrl,
  isSafeBlogMediaUrl,
  normalizeBlogSlug,
  normalizeBlogTags,
  parseBlogMarkdown,
  toPublicBlogPost,
  type AdminBlogPostRecord,
  type PublicBlogPost,
} from "@/domain/blog";

function makeRecord(overrides: Partial<AdminBlogPostRecord> = {}): AdminBlogPostRecord {
  return {
    id: "pst_001",
    slug: "como-identificar-falsa-promocao",
    title: "7 sinais de que aquela promoção não é tão boa quanto parece",
    excerpt:
      "Aprenda a comparar preço anterior, condições do cupom e valor do frete antes de comprar.",
    contentMarkdown:
      "## O preço anterior importa\n\nSempre compare o mesmo modelo em mais de uma loja antes de fechar o carrinho.\n\n- Some o frete\n- Confira regras de Pix",
    category: "comprar-melhor",
    tags: ["promoções", "frete"],
    coverImageUrl: "",
    coverImageAlt: "",
    authorName: "Equipe Editorial",
    seoTitle: "",
    seoDescription: "",
    featured: false,
    status: "published",
    version: 1,
    readingTimeMinutes: 1,
    publishedAt: "2026-12-08T12:00:00.000Z",
    archivedAt: null,
    createdAt: "2026-12-08T10:00:00.000Z",
    updatedAt: "2026-12-08T12:00:00.000Z",
    createdBy: "usr_1",
    updatedBy: "usr_1",
    ...overrides,
  };
}

describe("Domínio do blog: normalização, segurança e regras editoriais", () => {
  it("normaliza slugs removendo acentos, pontuação e barras laterais", () => {
    expect(normalizeBlogSlug("7 Sinais de Promoção Falsa! (Guia 2026)")).toBe(
      "7-sinais-de-promocao-falsa-guia-2026",
    );
    expect(normalizeBlogSlug("   ---Ação & Economia---  ")).toBe("acao-economia");
  });

  it("normaliza tags deduplicando sem diferenciar acentos e limitando a 8", () => {
    expect(
      normalizeBlogTags(["  Frete ", "frete", "Cupons", "A", "B", "C", "D", "E", "F", "G", "H"]),
    ).toEqual(["Frete", "Cupons", "A", "B", "C", "D", "E", "F"]);
  });

  it("bloqueia URLs inseguras em capas e links de Markdown", () => {
    expect(isSafeBlogMediaUrl("")).toBe(true);
    expect(isSafeBlogMediaUrl("/og-pescaofertas.jpg")).toBe(true);
    expect(isSafeBlogMediaUrl("https://cdn.exemplo.com/capa.webp")).toBe(true);
    expect(isSafeBlogMediaUrl("http://cdn.exemplo.com/capa.webp")).toBe(false);
    expect(isSafeBlogMediaUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeBlogMediaUrl("//evil.example/img.jpg")).toBe(false);
    expect(isSafeBlogMediaUrl("https://user:pass@evil.example/a.png")).toBe(false);

    expect(isSafeBlogLinkUrl("/ofertas")).toBe(true);
    expect(isSafeBlogLinkUrl("#secao-1")).toBe(true);
    expect(isSafeBlogLinkUrl("https://pescaoferta.com/cupons")).toBe(true);
    expect(isSafeBlogLinkUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeBlogLinkUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeBlogLinkUrl("//evil.example")).toBe(false);
  });

  it("calcula palavras e tempo de leitura a partir do texto real", () => {
    expect(countBlogWords("")).toBe(0);
    expect(estimateReadingTimeMinutes("")).toBe(0);
    const body = Array.from({ length: 420 }, (_, i) => `palavra${i}`).join(" ");
    expect(countBlogWords(body)).toBe(420);
    expect(estimateReadingTimeMinutes(body)).toBe(3);
  });

  it("exige campos editoriais e acessibilidade da capa antes de publicar", () => {
    const issues = evaluateBlogPostPublishReadiness({
      title: "Curto",
      slug: "ab",
      excerpt: "Resumo curto",
      contentMarkdown: "Texto pequeno demais.",
      category: "invalida",
      authorName: "A",
      coverImageUrl: "https://exemplo.com/capa.jpg",
      coverImageAlt: "",
    });

    const fields = issues.map((item) => item.field);
    expect(fields).toEqual(
      expect.arrayContaining([
        "title",
        "slug",
        "excerpt",
        "contentMarkdown",
        "category",
        "authorName",
        "coverImageAlt",
      ]),
    );

    const ready = evaluateBlogPostPublishReadiness({
      title: "Antes de parcelar uma compra, faça estas contas",
      slug: "antes-de-parcelar-faca-estas-contas",
      excerpt: "Entenda juros embutidos, desconto no Pix e impacto no orçamento mensal.",
      contentMarkdown:
        "## Compare o preço à vista e parcelado\n\nAntes de dividir em várias vezes, calcule quanto o produto custa no pagamento à vista e confira se há juros.",
      category: "economia-no-dia-a-dia",
      authorName: "Giulia",
      coverImageUrl: "https://exemplo.com/capa.jpg",
      coverImageAlt: "Planilha simples comparando preço à vista e parcelado",
    });
    expect(ready).toEqual([]);
  });

  it("projeta somente artigos publicados com data válida e oculta rascunhos/arquivados", () => {
    const now = Date.parse("2026-12-09T00:00:00.000Z");
    expect(toPublicBlogPost(makeRecord({ status: "draft" }), now)).toBeNull();
    expect(
      toPublicBlogPost(
        makeRecord({ status: "archived", archivedAt: "2026-12-08T15:00:00.000Z" }),
        now,
      ),
    ).toBeNull();
    expect(
      toPublicBlogPost(makeRecord({ publishedAt: "2026-12-10T00:00:00.000Z" }), now),
    ).toBeNull();

    const visible = toPublicBlogPost(makeRecord({ readingTimeMinutes: 99 }), now);
    expect(visible).not.toBeNull();
    expect(visible?.categoryLabel).toBe("Comprar melhor");
    expect(visible?.readingTimeMinutes).toBe(1);
  });
});

describe("Parser seguro de Markdown editorial", () => {
  it("gera AST estruturada, rebaixa H1 para H2 e cria âncoras únicas para o índice", () => {
    const md = [
      "# Título interno",
      "",
      "Texto com **negrito**, *itálico*, `código` e [ofertas](/ofertas).",
      "",
      "## Frete e prazo",
      "- Item 1",
      "- Item 2",
      "",
      "### Frete e prazo",
      "1. Primeiro passo",
      "2. Segundo passo",
      "",
      "> Atenção ao valor total no carrinho.",
      "",
      "---",
    ].join("\n");

    const blocks = parseBlogMarkdown(md);
    expect(blocks.map((b) => b.kind)).toEqual([
      "heading",
      "paragraph",
      "heading",
      "list",
      "heading",
      "list",
      "blockquote",
      "hr",
    ]);

    const headings = extractBlogHeadings(md);
    expect(headings).toEqual([
      { id: "titulo-interno", text: "Título interno", level: 2 },
      { id: "frete-e-prazo", text: "Frete e prazo", level: 2 },
      { id: "frete-e-prazo-2", text: "Frete e prazo", level: 3 },
    ]);
  });

  it("neutraliza protocolos maliciosos e preserva HTML bruto como texto literal", () => {
    const md =
      'Veja [clique aqui](javascript:alert(1)) e [outro](data:text/html,<script>x</script>) e <script>alert("xss")</script>.';
    const blocks = parseBlogMarkdown(md);
    expect(blocks).toHaveLength(1);
    const para = blocks[0];
    expect(para.kind).toBe("paragraph");
    if (para.kind === "paragraph") {
      expect(para.children.some((node) => node.kind === "link")).toBe(false);
      const renderedText = para.children
        .map((node) => (node.kind === "text" ? node.value : ""))
        .join("");
      expect(renderedText).toContain("clique aqui");
      expect(renderedText).toContain('<script>alert("xss")</script>');
    }
  });
});

describe("Busca, filtros e artigos relacionados", () => {
  const words = (count: number) =>
    Array.from({ length: count }, (_, idx) => `termo${idx}`).join(" ");
  const posts: PublicBlogPost[] = [
    toPublicBlogPost(
      makeRecord({
        id: "pst_1",
        slug: "guia-frete",
        title: "O frete que engole seu desconto",
        category: "economia-no-dia-a-dia",
        tags: ["frete", "carrinho"],
        contentMarkdown: `## Frete real\n\n${words(660)}`,
        readingTimeMinutes: 4,
        publishedAt: "2026-12-06T12:00:00.000Z",
      }),
      Date.parse("2026-12-09T00:00:00.000Z"),
    )!,
    toPublicBlogPost(
      makeRecord({
        id: "pst_2",
        slug: "regras-cupom",
        title: "Como ler regras de cupom sem cair em pegadinha",
        category: "cupons-e-descontos",
        tags: ["cupons", "carrinho"],
        contentMarkdown: `## Regras\n\n${words(300)}`,
        readingTimeMinutes: 2,
        publishedAt: "2026-12-08T12:00:00.000Z",
      }),
      Date.parse("2026-12-09T00:00:00.000Z"),
    )!,
    toPublicBlogPost(
      makeRecord({
        id: "pst_3",
        slug: "parcelamento-sem-juros",
        title: "Antes de parcelar uma compra, faça estas contas",
        category: "economia-no-dia-a-dia",
        tags: ["parcelamento", "frete"],
        contentMarkdown: `## Parcelamento\n\n${words(850)}`,
        readingTimeMinutes: 5,
        publishedAt: "2026-12-07T12:00:00.000Z",
      }),
      Date.parse("2026-12-09T00:00:00.000Z"),
    )!,
  ];

  it("filtra por busca sem acento, categoria e ordena por data ou tempo de leitura", () => {
    const bySearch = filterAndSortPublicBlogPosts(posts, {
      term: "faca estas contas",
      category: "all",
      tag: null,
      sort: "recent",
    });
    expect(bySearch.map((p) => p.slug)).toEqual(["parcelamento-sem-juros"]);

    const byReadingTime = filterAndSortPublicBlogPosts(posts, {
      term: "",
      category: "all",
      tag: null,
      sort: "reading_time",
    });
    expect(byReadingTime.map((p) => p.slug)).toEqual([
      "regras-cupom",
      "guia-frete",
      "parcelamento-sem-juros",
    ]);
  });

  it("prioriza artigos da mesma categoria e com tags em comum nos relacionados", () => {
    const related = findRelatedBlogPosts(posts[0], posts, 2);
    expect(related.map((p) => p.slug)).toEqual(["parcelamento-sem-juros", "regras-cupom"]);
  });
});
