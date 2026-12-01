import type { ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const SOL_DIALOG_CONTENT =
  "theme-solaris sol-inner-page fixed inset-x-0 bottom-0 top-auto max-h-[90dvh] w-full max-w-none translate-x-0 translate-y-0 gap-4 overflow-y-auto overscroll-contain rounded-t-[2rem] border border-border bg-card p-[var(--gutter)] text-foreground shadow-float sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[2rem] sm:p-6";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  /** Bloco de resumo opcional (produto, cupom, etc.). */
  summary?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
}

/**
 * Confirmação genérica em formato bottom-sheet no mobile e diálogo centrado no
 * desktop. Acessibilidade (Escape, foco preso, bloqueio de rolagem) vem do Radix.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  summary,
  confirmLabel,
  cancelLabel = "Cancelar",
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={SOL_DIALOG_CONTENT}>
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold tracking-[-0.02em] text-foreground">
            {title}
          </DialogTitle>
          <DialogDescription className="pt-1 text-sm leading-relaxed text-muted-foreground">
            {description}
          </DialogDescription>
        </DialogHeader>

        {summary}

        <DialogFooter className="gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="sol-pill-ghost w-full text-sm sm:w-auto"
          >
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} className="sol-pill w-full text-sm sm:w-auto">
            {confirmLabel}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
