/**
 * RENDERIZADOR SEGURO DE MARKDOWN EDITORIAL
 * ---------------------------------------------------------------------------
 * Renderiza a AST produzida por `parseBlogMarkdown` em elementos React puros,
 * sem `dangerouslySetInnerHTML`. Reutilizado tanto no artigo público quanto na
 * prévia em tempo real do `/admin/blog`.
 */

import { Fragment, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Quote } from "lucide-react";

import { parseBlogMarkdown, type MarkdownBlockNode, type MarkdownInlineNode } from "@/domain/blog";
import { cn } from "@/lib/utils";

interface MarkdownContentProps {
  readonly markdown: string;
  readonly className?: string;
}

function renderInlineNodes(nodes: readonly MarkdownInlineNode[], keyPrefix: string): ReactNode {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (node.kind) {
      case "text":
        return <Fragment key={key}>{node.value}</Fragment>;
      case "strong":
        return (
          <strong key={key} className="font-bold text-[var(--ink,var(--foreground))]">
            {renderInlineNodes(node.children, key)}
          </strong>
        );
      case "em":
        return (
          <em key={key} className="italic">
            {renderInlineNodes(node.children, key)}
          </em>
        );
      case "code":
        return (
          <code
            key={key}
            className="rounded-md bg-[var(--tint,var(--secondary))] px-1.5 py-0.5 font-mono text-[0.875em] text-[var(--ink,var(--foreground))]"
          >
            {node.value}
          </code>
        );
      case "link": {
        const isInternal = node.href.startsWith("/") && !node.href.startsWith("//");
        const isHash = node.href.startsWith("#");
        const linkClass =
          "font-semibold text-[var(--brand,var(--primary))] underline decoration-[var(--brand,var(--primary))]/45 underline-offset-4 transition-colors hover:decoration-[var(--brand,var(--primary))] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink,var(--ring))]";

        if (isInternal) {
          return (
            <Link key={key} to={node.href} className={linkClass}>
              {node.label}
            </Link>
          );
        }
        if (isHash) {
          return (
            <a key={key} href={node.href} className={linkClass}>
              {node.label}
            </a>
          );
        }
        return (
          <a
            key={key}
            href={node.href}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(linkClass, "inline-flex items-baseline gap-0.5")}
          >
            <span>{node.label}</span>
            <ArrowUpRight className="inline size-3.5 shrink-0 translate-y-0.5" aria-hidden />
          </a>
        );
      }
    }
  });
}

function renderBlock(block: MarkdownBlockNode, index: number): ReactNode {
  const key = `blk-${index}`;
  const isFirst = index === 0;
  switch (block.kind) {
    case "heading":
      if (block.level === 2) {
        return (
          <h2
            key={key}
            id={block.id}
            className={cn(
              "scroll-mt-28 text-balance text-[1.55rem] font-extrabold leading-[1.12] tracking-[-0.025em] text-[var(--ink,var(--foreground))] sm:text-[1.85rem]",
              isFirst ? "mt-0 mb-2.5" : "mt-9 mb-2.5",
            )}
          >
            {renderInlineNodes(block.children, key)}
          </h2>
        );
      }
      return (
        <h3
          key={key}
          id={block.id}
          className={cn(
            "scroll-mt-28 text-balance text-[1.18rem] font-bold leading-[1.25] tracking-[-0.015em] text-[var(--ink,var(--foreground))] sm:text-[1.35rem]",
            isFirst ? "mt-0 mb-2" : "mt-7 mb-2",
          )}
        >
          {renderInlineNodes(block.children, key)}
        </h3>
      );

    case "paragraph":
      return (
        <p
          key={key}
          className={cn(
            "text-pretty text-[1rem] !leading-[1.75] text-[var(--ink,var(--foreground))]/90 sm:text-[1.0625rem]",
            isFirst ? "mt-0" : "mt-4",
          )}
        >
          {renderInlineNodes(block.children, key)}
        </p>
      );

    case "list": {
      const ListTag = block.ordered ? "ol" : "ul";
      return (
        <ListTag
          key={key}
          className={cn(
            "mt-4 flex flex-col gap-2.5 pl-6 text-[1rem] text-[var(--ink,var(--foreground))]/90 sm:text-[1.0625rem]",
            block.ordered ? "list-decimal" : "list-disc",
          )}
        >
          {block.items.map((item, itemIdx) => (
            <li
              key={`${key}-li-${itemIdx}`}
              className="pl-1 text-pretty !leading-[1.7] marker:font-bold marker:text-[var(--brand,var(--primary))]"
            >
              {renderInlineNodes(item, `${key}-li-${itemIdx}`)}
            </li>
          ))}
        </ListTag>
      );
    }

    case "blockquote":
      return (
        <blockquote
          key={key}
          className="mt-6 flex items-start gap-3.5 rounded-2xl border border-[var(--line,var(--border))] bg-[var(--tint,var(--secondary))] px-5 py-4 text-[0.98rem] text-[var(--ink,var(--foreground))]"
        >
          <Quote
            className="mt-1 size-5 shrink-0 text-[var(--brand,var(--primary))]"
            strokeWidth={2.2}
            aria-hidden
          />
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            {block.paragraphs.map((para, pIdx) => (
              <p key={`${key}-bq-${pIdx}`} className="text-pretty !leading-[1.7]">
                {renderInlineNodes(para, `${key}-bq-${pIdx}`)}
              </p>
            ))}
          </div>
        </blockquote>
      );

    case "code_block":
      return (
        <pre
          key={key}
          className="mt-5 overflow-x-auto rounded-2xl border border-[var(--line,var(--border))] bg-[var(--ink)] px-4 py-3.5 font-mono text-[0.875rem] leading-relaxed text-[var(--ink-foreground,#FFFFFF)]"
        >
          <code
            data-language={block.language || undefined}
            className="text-[var(--ink-foreground,#FFFFFF)]"
          >
            {block.code}
          </code>
        </pre>
      );

    case "hr":
      return <hr key={key} className="my-7 border-t border-[var(--line,var(--border))]" />;
  }
}

export function MarkdownContent({ markdown, className }: MarkdownContentProps) {
  const blocks = parseBlogMarkdown(markdown);
  if (blocks.length === 0) {
    return null;
  }

  return (
    <div className={cn("break-words", className)}>
      {blocks.map((block, index) => renderBlock(block, index))}
    </div>
  );
}
