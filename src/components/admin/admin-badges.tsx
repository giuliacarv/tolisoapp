/**
 * COMPONENTES DE STATUS E PROVENIÊNCIA — CENTRAL DE OPERAÇÕES (SOLARIS)
 * ---------------------------------------------------------------------------
 * Disciplina visual: rótulos concisos, contraste AA, sem ruído decorativo.
 */

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  FileEdit,
  Loader2,
  PauseCircle,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import type {
  CaptureItemStatus,
  DraftWorkflowStatus,
  FieldProvenanceSource,
  PublicVisibilityState,
} from "@/domain/admin/types";
import { cn } from "@/lib/utils";

const BASE_PILL =
  "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[0.6875rem] font-medium leading-5 whitespace-nowrap ring-1 ring-inset ring-current/15 [&>svg]:size-3";

export function CaptureStatusBadge({ status }: { status: CaptureItemStatus }) {
  switch (status) {
    case "queued":
      return (
        <span className={cn(BASE_PILL, "bg-secondary text-muted-foreground")}>
          <Clock className="size-3.5" aria-hidden />
          Na fila
        </span>
      );
    case "processing":
      return (
        <span className={cn(BASE_PILL, "bg-accent/10 text-accent")}>
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
          Processando
        </span>
      );
    case "ready_for_review":
      return (
        <span className={cn(BASE_PILL, "bg-saving/12 text-saving")}>
          <CheckCircle2 className="size-3.5" aria-hidden />
          Pronto para revisar
        </span>
      );
    case "partial":
      return (
        <span className={cn(BASE_PILL, "bg-[var(--sol-soft)] text-[var(--sol-strong)]")}>
          <AlertTriangle className="size-3.5" aria-hidden />
          Extração parcial
        </span>
      );
    case "duplicate_detected":
      return (
        <span className={cn(BASE_PILL, "bg-amber/20 text-foreground")}>
          <Copy className="size-3.5" aria-hidden />
          Possível duplicidade
        </span>
      );
    case "failed":
      return (
        <span className={cn(BASE_PILL, "bg-destructive/12 text-destructive")}>
          <XCircle className="size-3.5" aria-hidden />
          Falha na extração
        </span>
      );
    case "promoted":
      return (
        <span className={cn(BASE_PILL, "bg-secondary text-foreground")}>
          <FileEdit className="size-3.5" aria-hidden />
          Em rascunho
        </span>
      );
    case "discarded":
      return (
        <span className={cn(BASE_PILL, "bg-secondary text-muted-foreground line-through")}>
          Descartado
        </span>
      );
  }
}

export function DraftStatusBadge({ status }: { status: DraftWorkflowStatus }) {
  switch (status) {
    case "draft":
      return (
        <span className={cn(BASE_PILL, "bg-secondary text-foreground")}>
          <FileEdit className="size-3.5" aria-hidden />
          Rascunho
        </span>
      );
    case "ready_for_review":
      return (
        <span className={cn(BASE_PILL, "bg-[var(--sol-soft)] text-[var(--sol-strong)]")}>
          <Clock className="size-3.5" aria-hidden />
          Aguardando revisão
        </span>
      );
    case "reviewed":
      return (
        <span className={cn(BASE_PILL, "bg-accent/10 text-accent")}>
          <ShieldCheck className="size-3.5" aria-hidden />
          Conferido
        </span>
      );
    case "published":
      return (
        <span className={cn(BASE_PILL, "bg-saving/12 text-saving")}>
          <CheckCircle2 className="size-3.5" aria-hidden />
          Publicado
        </span>
      );
    case "archived":
      return <span className={cn(BASE_PILL, "bg-secondary text-muted-foreground")}>Arquivado</span>;
  }
}

export function VisibilityBadge({ state, label }: { state: PublicVisibilityState; label: string }) {
  if (state === "visible") {
    return (
      <span className={cn(BASE_PILL, "bg-saving/12 text-saving")}>
        <CheckCircle2 className="size-3.5" aria-hidden />
        {label}
      </span>
    );
  }
  if (state === "paused" || state === "archived") {
    return (
      <span className={cn(BASE_PILL, "bg-secondary text-muted-foreground")}>
        <PauseCircle className="size-3.5" aria-hidden />
        {label}
      </span>
    );
  }
  return (
    <span className={cn(BASE_PILL, "bg-destructive/12 text-destructive")}>
      <AlertTriangle className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}

export function ProvenanceTag({
  source,
  humanLocked,
}: {
  source?: FieldProvenanceSource;
  humanLocked?: boolean;
}) {
  if (!source) return null;
  if (source === "ai_suggested") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-accent/10 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-accent">
        <Sparkles className="size-3" aria-hidden />
        Sugerido por IA
      </span>
    );
  }
  if (source === "catalog_reused") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-saving/10 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-saving">
        <Database className="size-3" aria-hidden />
        Reaproveitado
      </span>
    );
  }
  if (source === "manual" || humanLocked) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-1.5 py-0.5 text-[0.6875rem] font-semibold text-muted-foreground">
        Editado
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--sol-soft)] px-1.5 py-0.5 text-[0.6875rem] font-semibold text-[var(--sol-strong)]">
      Extraído
    </span>
  );
}
