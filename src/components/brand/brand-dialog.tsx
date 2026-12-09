import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Pop-up da marca: `sheet` (folha inferior no celular, centralizada no desktop)
 * para confirmar resgate e cadastro; `modal` central para bloqueios.
 */
export function BrandDialog({
  open,
  onClose,
  variant,
  title,
  titleClassName,
  children,
}: {
  open: boolean;
  onClose: () => void;
  variant: "sheet" | "modal";
  title: string;
  titleClassName?: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <Dialog.Portal>
        <Dialog.Overlay className="scrim !fixed z-50" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            "tl fixed z-50 max-h-[92dvh] overflow-y-auto text-[var(--ink)]",
            variant === "sheet"
              ? "sheet inset-x-0 bottom-0 sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[440px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[32px]"
              : "modal left-1/2 top-1/2 w-[calc(100vw-32px)] max-w-[400px] -translate-x-1/2 -translate-y-1/2",
          )}
        >
          {variant === "sheet" ? <span className="sheet__grab" aria-hidden /> : null}
          <Dialog.Close aria-label="Fechar" className="icon-btn !absolute right-3.5 top-3.5 z-10">
            <X className="size-5" aria-hidden />
          </Dialog.Close>
          <Dialog.Title
            className={cn(
              "disp m-0 text-[28px] leading-none",
              variant === "sheet" && "pr-12",
              titleClassName,
            )}
          >
            {title}
          </Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
