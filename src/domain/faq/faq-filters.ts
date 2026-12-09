import { SITE_URL } from "@/config/site";
import type { FaqCategory, FaqEntry } from "@/data/faq";
import { normalizeText } from "@/domain/products/filters";

export interface FaqFilterCriteria {
  term?: string;
  category?: FaqCategory | null;
}

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

const DEFAULT_CANONICAL_ORIGIN = SITE_URL.startsWith("https://")
  ? SITE_URL
  : "https://pescaoferta.com";

function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function buildUrl(path: string, origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, "");
  if (!path || path === "/") return `${cleanOrigin}/`;
  return `${cleanOrigin}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Quebra o termo normalizado em palavras únicas para busca tolerante à ordem. */
export function tokenizeFaqTerm(term: string): string[] {
  const normalized = normalizeText(term);
  if (!normalized) return [];
  return [...new Set(normalized.split(" ").filter(Boolean))];
}

function buildSearchableText(entry: FaqEntry): {
  question: string;
  keywords: string;
  category: string;
  answer: string;
  all: string;
} {
  const question = normalizeText(entry.question);
  const keywords = normalizeText((entry.keywords ?? []).join(" "));
  const category = normalizeText(entry.category);
  const answer = normalizeText([entry.answer, ...(entry.highlights ?? [])].join(" "));
  return {
    question,
    keywords,
    category,
    answer,
    all: `${question} ${keywords} ${category} ${answer}`,
  };
}

function scoreEntry(entry: FaqEntry, tokens: readonly string[], fullTerm: string): number {
  const fields = buildSearchableText(entry);
  if (!tokens.every((token) => fields.all.includes(token))) return -1;

  let score = 0;
  if (fields.question.includes(fullTerm)) score += 60;
  if (fields.keywords.includes(fullTerm)) score += 40;
  if (fields.answer.includes(fullTerm)) score += 20;

  for (const token of tokens) {
    if (fields.question.includes(token)) score += 16;
    if (fields.keywords.includes(token)) score += 12;
    if (fields.category.includes(token)) score += 8;
    if (fields.answer.includes(token)) score += 4;
  }

  return score;
}

/**
 * Filtra perguntas por categoria e múltiplos termos sem acento/caixa.
 * Quando há busca textual, ordena por relevância (pergunta > sinônimos > categoria > resposta)
 * mantendo a ordem original em caso de empate.
 */
export function filterFaqEntries(
  entries: readonly FaqEntry[],
  { term = "", category = null }: FaqFilterCriteria,
): FaqEntry[] {
  const normalizedTerm = normalizeText(term);
  const tokens = tokenizeFaqTerm(term);

  const byCategory = category
    ? entries.filter((entry) => entry.category === category)
    : [...entries];
  if (tokens.length === 0) return byCategory;

  return byCategory
    .map((entry, index) => ({
      entry,
      index,
      score: scoreEntry(entry, tokens, normalizedTerm),
    }))
    .filter((item) => item.score >= 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((item) => item.entry);
}

/** Conta quantas perguntas cada categoria tem para o termo atual. */
export function countFaqByCategory(
  entries: readonly FaqEntry[],
  categories: readonly FaqCategory[],
  term = "",
): Record<FaqCategory, number> {
  const filtered = filterFaqEntries(entries, { term, category: null });
  const counts = Object.fromEntries(categories.map((category) => [category, 0])) as Record<
    FaqCategory,
    number
  >;

  for (const entry of filtered) {
    counts[entry.category] += 1;
  }

  return counts;
}

/**
 * Divide `text` em trechos normais e destacados para os termos buscados,
 * respeitando acentos do português (ex.: buscar "credito" destaca "crédito").
 * Função pura sem HTML injetado.
 */
export function splitHighlightSegments(text: string, term: string): HighlightSegment[] {
  const tokens = tokenizeFaqTerm(term).filter((token) => token.length >= 2);
  if (!text || tokens.length === 0) {
    return text ? [{ text, highlighted: false }] : [];
  }

  const normalizedChars: string[] = [];
  const charSpans: Array<{ start: number; end: number }> = [];

  let offset = 0;
  for (const codePoint of text) {
    const end = offset + codePoint.length;
    const stripped = codePoint
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

    for (const normalizedChar of stripped) {
      normalizedChars.push(normalizedChar);
      charSpans.push({ start: offset, end });
    }
    offset = end;
  }

  const normalizedText = normalizedChars.join("");
  const ranges: Array<{ start: number; end: number }> = [];

  for (const token of tokens) {
    let from = 0;
    while (from < normalizedText.length) {
      const matchIndex = normalizedText.indexOf(token, from);
      if (matchIndex === -1) break;
      const lastIndex = matchIndex + token.length - 1;
      const startSpan = charSpans[matchIndex];
      const endSpan = charSpans[lastIndex];
      if (startSpan && endSpan) {
        ranges.push({ start: startSpan.start, end: endSpan.end });
      }
      from = matchIndex + token.length;
    }
  }

  if (ranges.length === 0) {
    return [{ text, highlighted: false }];
  }

  ranges.sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: Array<{ start: number; end: number }> = [];
  for (const range of ranges) {
    const previous = merged.at(-1);
    if (previous && range.start <= previous.end) {
      previous.end = Math.max(previous.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }

  const segments: HighlightSegment[] = [];
  let cursor = 0;
  for (const range of merged) {
    if (range.start > cursor) {
      segments.push({ text: text.slice(cursor, range.start), highlighted: false });
    }
    segments.push({ text: text.slice(range.start, range.end), highlighted: true });
    cursor = range.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), highlighted: false });
  }

  return segments;
}

/** Valida categoria recebida da URL, ignorando valores desconhecidos. */
export function parseFaqCategory(
  value: unknown,
  categories: readonly FaqCategory[],
): FaqCategory | null {
  if (typeof value !== "string") return null;
  const normalized = normalizeText(value);
  return categories.find((category) => normalizeText(category) === normalized) ?? null;
}

/**
 * Gera grafo JSON-LD (`FAQPage` + `BreadcrumbList`) somente com perguntas e
 * respostas factuais estáticas, serializado com escape seguro para `<script>`.
 */
export function buildFaqStructuredData(
  entries: readonly FaqEntry[],
  origin = DEFAULT_CANONICAL_ORIGIN,
): string {
  const homeUrl = buildUrl("/", origin);
  const pageUrl = buildUrl("/ajuda", origin);

  return serializeJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        "@id": `${pageUrl}#faqpage`,
        url: pageUrl,
        name: "Central de Ajuda e Perguntas Frequentes",
        inLanguage: "pt-BR",
        isPartOf: { "@id": `${homeUrl}#website` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        mainEntity: entries.map((entry) => ({
          "@type": "Question",
          name: entry.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: entry.highlights?.length
              ? `${entry.answer} ${entry.highlights.join(" ")}`
              : entry.answer,
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Início", item: homeUrl },
          { "@type": "ListItem", position: 2, name: "Central de ajuda", item: pageUrl },
        ],
      },
    ],
  });
}
