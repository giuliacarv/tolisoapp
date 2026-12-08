import { AlertTriangle, LoaderCircle } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface AccountConfirmDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly description: string;
  readonly confirmLabel: string;
  readonly pendingLabel?: string;
  readonly isPending?: boolean;
  readonly onConfirm: () => void;
}

/**
 * Diálogo de confirmação acessível (Radix Dialog) para ações destrutivas
 * dentro do painel do cliente, evitando limpeza acidental de listas.
 */
export function AccountConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pendingLabel = "Processando…",
  isPending = false,
  onConfirm,
}: AccountConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!isPending ? onOpenChange(nextOpen) : null)}>
      <DialogContent className="theme-solaris sol-inner-page max-w-md rounded-[2rem] border border-border bg-card p-6 text-foreground shadow-float sm:p-7">
        <DialogHeader className="text-left">
          <span className="mb-3 inline-grid size-11 place-items-center rounded-2xl bg-destructive/10 text-destructive">
            <AlertTriangle className="size-5" strokeWidth={2.2} aria-hidden />
          </span>
          <DialogTitle className="text-xl font-extrabold tracking-[-0.02em] text-foreground">
            {title}
          </DialogTitle>
          <DialogDescription className="pt-1 text-sm leading-relaxed text-muted-foreground">
            {description}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mt-2 flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-2.5 sm:space-x-0">
          <button
            type="button"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
            className="sol-pill-ghost w-full text-sm sm:w-auto"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isPending}
            aria-busy={isPending}
            onClick={onConfirm}
            className="inline-flex min-h-[2.875rem] w-full items-center justify-center gap-2 rounded-full bg-destructive px-5 text-sm font-semibold text-destructive-foreground transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {isPending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
            {isPending ? pendingLabel : confirmLabel}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
