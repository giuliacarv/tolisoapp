/**
 * PARSER SEGURO DE MARKDOWN EDITORIAL (ZERO HTML CRU / ZERO XSS)
 * ---------------------------------------------------------------------------
 * Converte Markdown editorial em uma AST estruturada para renderização React.
 * Nunca produz HTML bruto e bloqueia protocolos inseguros em links.
 */

import type { BlogHeadingItem } from "./types";

export type MarkdownInlineNode =
  | { readonly kind: "text"; readonly value: string }
  | { readonly kind: "strong"; readonly children: readonly MarkdownInlineNode[] }
  | { readonly kind: "em"; readonly children: readonly MarkdownInlineNode[] }
  | { readonly kind: "code"; readonly value: string }
  | { readonly kind: "link"; readonly label: string; readonly href: string };

export type MarkdownBlockNode =
  | {
      readonly kind: "heading";
      readonly level: 2 | 3;
      readonly id: string;
      readonly text: string;
      readonly children: readonly MarkdownInlineNode[];
    }
  | { readonly kind: "paragraph"; readonly children: readonly MarkdownInlineNode[] }
  | {
      readonly kind: "list";
      readonly ordered: boolean;
      readonly items: readonly (readonly MarkdownInlineNode[])[];
    }
  | {
      readonly kind: "blockquote";
      readonly paragraphs: readonly (readonly MarkdownInlineNode[])[];
    }
  | { readonly kind: "code_block"; readonly language: string; readonly code: string }
  | { readonly kind: "hr" };

function hasControlOrWhitespace(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || /\s/.test(value[i])) return true;
  }
  return false;
}

/**
 * Aceita apenas URLs relativas seguras (`/caminho`), âncoras (`#secao`) ou
 * URLs absolutas `https://` / `http://` sem credenciais nem caracteres de controle.
 */
export function isSafeBlogLinkUrl(rawUrl: string): boolean {
  const value = rawUrl.trim();
  if (!value || hasControlOrWhitespace(value)) return false;
  if (value.startsWith("#")) return value.length > 1;
  if (value.startsWith("/")) return !value.startsWith("//") && !value.startsWith("/\\");
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    if (parsed.username || parsed.password) return false;
    return Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function slugifyHeadingText(text: string): string {
  const normalized = text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized || "secao";
}

function stripInlineSyntax(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .trim();
}

export function parseInlineMarkdown(input: string, depth = 0): MarkdownInlineNode[] {
  if (!input) return [];
  if (depth > 4) return [{ kind: "text", value: input }];

  const nodes: MarkdownInlineNode[] = [];
  let cursor = 0;

  const pushText = (chunk: string) => {
    if (!chunk) return;
    const prev = nodes[nodes.length - 1];
    if (prev && prev.kind === "text") {
      nodes[nodes.length - 1] = { kind: "text", value: prev.value + chunk };
    } else {
      nodes.push({ kind: "text", value: chunk });
    }
  };

  while (cursor < input.length) {
    // 1. Código inline: `texto`
    if (input[cursor] === "`") {
      const end = input.indexOf("`", cursor + 1);
      if (end > cursor + 1) {
        nodes.push({ kind: "code", value: input.slice(cursor + 1, end) });
        cursor = end + 1;
        continue;
      }
    }

    // 2. Link seguro: [rótulo](url)
    if (input[cursor] === "[") {
      const closeBracket = input.indexOf("]", cursor + 1);
      if (closeBracket > cursor + 1 && input[closeBracket + 1] === "(") {
        const closeParen = input.indexOf(")", closeBracket + 2);
        if (closeParen > closeBracket + 2) {
          const label = input.slice(cursor + 1, closeBracket).trim();
          const href = input.slice(closeBracket + 2, closeParen).trim();
          if (label && isSafeBlogLinkUrl(href)) {
            nodes.push({ kind: "link", label, href });
            cursor = closeParen + 1;
            continue;
          }
          // Link com protocolo inseguro vira texto simples sem perder o rótulo.
          if (label) {
            pushText(label);
            cursor = closeParen + 1;
            continue;
          }
        }
      }
    }

    // 3. Negrito: **texto**
    if (input.startsWith("**", cursor)) {
      const end = input.indexOf("**", cursor + 2);
      if (end > cursor + 2) {
        const inner = input.slice(cursor + 2, end);
        nodes.push({ kind: "strong", children: parseInlineMarkdown(inner, depth + 1) });
        cursor = end + 2;
        continue;
      }
    }

    // 4. Itálico: *texto*
    if (input[cursor] === "*" && !input.startsWith("**", cursor)) {
      const end = input.indexOf("*", cursor + 1);
      if (end > cursor + 1) {
        const inner = input.slice(cursor + 1, end);
        if (inner.trim().length > 0) {
          nodes.push({ kind: "em", children: parseInlineMarkdown(inner, depth + 1) });
          cursor = end + 1;
          continue;
        }
      }
    }

    pushText(input[cursor]);
    cursor += 1;
  }

  return nodes;
}

const HEADING_RE = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const HR_RE = /^(?:-{3,}|\*{3,}|_{3,})\s*$/;
const UNORDERED_ITEM_RE = /^[-*+]\s+(.*)$/;
const ORDERED_ITEM_RE = /^\d+[.)]\s+(.*)$/;
const BLOCKQUOTE_RE = /^>\s?(.*)$/;
const FENCE_RE = /^```([a-zA-Z0-9_-]*)\s*$/;

function isBlockStarter(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  return (
    HEADING_RE.test(trimmed) ||
    HR_RE.test(trimmed) ||
    UNORDERED_ITEM_RE.test(trimmed) ||
    ORDERED_ITEM_RE.test(trimmed) ||
    BLOCKQUOTE_RE.test(trimmed) ||
    FENCE_RE.test(trimmed)
  );
}

export function parseBlogMarkdown(markdown: string): MarkdownBlockNode[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlockNode[] = [];
  const headingIds = new Map<string, number>();

  let index = 0;

  while (index < lines.length) {
    const rawLine = lines[index];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    // Bloco de código cercado
    const fenceMatch = FENCE_RE.exec(trimmed);
    if (fenceMatch) {
      const language = fenceMatch[1] ?? "";
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1; // fecha ```
      blocks.push({ kind: "code_block", language, code: codeLines.join("\n") });
      continue;
    }

    // Linha horizontal
    if (HR_RE.test(trimmed)) {
      blocks.push({ kind: "hr" });
      index += 1;
      continue;
    }

    // Cabeçalho (# e ## viram H2 para manter único H1 na página; ###+ viram H3)
    const headingMatch = HEADING_RE.exec(trimmed);
    if (headingMatch) {
      const hashes = headingMatch[1].length;
      const level: 2 | 3 = hashes <= 2 ? 2 : 3;
      const rawText = headingMatch[2].trim();
      const plainText = stripInlineSyntax(rawText);
      const baseId = slugifyHeadingText(plainText);
      const seen = headingIds.get(baseId) ?? 0;
      headingIds.set(baseId, seen + 1);
      const id = seen === 0 ? baseId : `${baseId}-${seen + 1}`;
      blocks.push({
        kind: "heading",
        level,
        id,
        text: plainText,
        children: parseInlineMarkdown(rawText),
      });
      index += 1;
      continue;
    }

    // Citação (> ...)
    if (BLOCKQUOTE_RE.test(trimmed)) {
      const quoteLines: string[] = [];
      while (index < lines.length) {
        const m = BLOCKQUOTE_RE.exec(lines[index].trim());
        if (!m) break;
        quoteLines.push(m[1]);
        index += 1;
      }
      const paragraphs: MarkdownInlineNode[][] = [];
      let buffer: string[] = [];
      for (const ql of quoteLines) {
        if (!ql.trim()) {
          if (buffer.length > 0) {
            paragraphs.push(parseInlineMarkdown(buffer.join(" ")));
            buffer = [];
          }
        } else {
          buffer.push(ql.trim());
        }
      }
      if (buffer.length > 0) {
        paragraphs.push(parseInlineMarkdown(buffer.join(" ")));
      }
      if (paragraphs.length > 0) {
        blocks.push({ kind: "blockquote", paragraphs });
      }
      continue;
    }

    // Lista não ordenada
    if (UNORDERED_ITEM_RE.test(trimmed)) {
      const items: MarkdownInlineNode[][] = [];
      while (index < lines.length) {
        const m = UNORDERED_ITEM_RE.exec(lines[index].trim());
        if (!m) break;
        items.push(parseInlineMarkdown(m[1].trim()));
        index += 1;
      }
      blocks.push({ kind: "list", ordered: false, items });
      continue;
    }

    // Lista ordenada
    if (ORDERED_ITEM_RE.test(trimmed)) {
      const items: MarkdownInlineNode[][] = [];
      while (index < lines.length) {
        const m = ORDERED_ITEM_RE.exec(lines[index].trim());
        if (!m) break;
        items.push(parseInlineMarkdown(m[1].trim()));
        index += 1;
      }
      blocks.push({ kind: "list", ordered: true, items });
      continue;
    }

    // Parágrafo contínuo
    const paragraphLines: string[] = [trimmed];
    index += 1;
    while (index < lines.length && !isBlockStarter(lines[index])) {
      paragraphLines.push(lines[index].trim());
      index += 1;
    }
    blocks.push({
      kind: "paragraph",
      children: parseInlineMarkdown(paragraphLines.join(" ")),
    });
  }

  return blocks;
}

export function extractBlogHeadings(markdown: string): BlogHeadingItem[] {
  return parseBlogMarkdown(markdown)
    .filter(
      (block): block is Extract<MarkdownBlockNode, { kind: "heading" }> => block.kind === "heading",
    )
    .map((block) => ({
      id: block.id,
      text: block.text,
      level: block.level,
    }));
}
