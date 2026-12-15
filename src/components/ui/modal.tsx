import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "@/components/icons";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  eyebrow?: React.ReactNode;
  /** Shown under the title, e.g. status badges. */
  meta?: React.ReactNode;
  /** Extra header buttons, before the close button. */
  actions?: React.ReactNode;
  icon?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  overlayClassName?: string;
  tone?: "default" | "danger";
  /** The rounded, softly tinted look with large titles. */
  soft?: boolean;
  /** Allow a tap outside to close. Off by default so forms are not lost. */
  dismissible?: boolean;
  /** No X, Escape or outside tap: the user has to use a footer action. */
  locked?: boolean;
  children: React.ReactNode;
};

/** Bottom sheet on phones, centered dialog from `sm` up. */
export const Modal = ({
  open,
  onClose,
  title,
  eyebrow,
  meta,
  actions,
  icon,
  footer,
  className,
  bodyClassName,
  overlayClassName,
  tone = "default",
  soft = false,
  dismissible = false,
  locked = false,
  children,
}: ModalProps) => {
  const { t } = useTranslation();

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            "fixed inset-0 z-[999] flex items-end justify-center bg-[#0f172a]/30 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 sm:items-center sm:p-6",
            overlayClassName,
          )}
        >
          <Dialog.Content
            aria-describedby={undefined}
            // Keeps the phone keyboard closed until the user taps a field.
            onOpenAutoFocus={(e) => {
              e.preventDefault();
              (e.currentTarget as HTMLElement).focus();
            }}
            onInteractOutside={(e) => (locked || !dismissible) && e.preventDefault()}
            onEscapeKeyDown={(e) => {
              // Same reason as above: Escape should close only this popup.
              e.stopPropagation();
              if (locked) e.preventDefault();
            }}
            className={cn(
              "flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[32px] bg-white/90 shadow-soft ring-1 ring-white/80 backdrop-blur-2xl outline-none duration-300 data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom sm:max-w-2xl sm:rounded-[32px] sm:data-[state=open]:zoom-in-95 sm:data-[state=open]:slide-in-from-bottom-4 sm:data-[state=closed]:zoom-out-95 sm:data-[state=closed]:slide-out-to-bottom-4",
                            className,
            )}
          >
            <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-border sm:hidden" />

            <div className={cn("flex items-center gap-3 px-5 py-3 sm:px-6 sm:py-4", "sm:pt-6")}>
              {icon && (
                <div
                  className={cn(
                    "flex h-12 w-12 shrink-0 items-center justify-center rounded-full",
                    tone === "danger" ? "bg-destructive/10 text-destructive" : "bg-accent text-foreground",
                  )}
                >
                  {icon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                {eyebrow && <p className="text-caption text-muted-foreground">{eyebrow}</p>}
                <Dialog.Title className={cn("text-foreground", soft ? "text-[26px] font-bold leading-tight tracking-[-0.02em]" : "text-title font-bold leading-tight tracking-[-0.02em]")}>{title}</Dialog.Title>
                {meta}
              </div>
              {actions}
              {!locked && (
                <Dialog.Close
                  aria-label={t("buttons.cancel")}
                  className={cn(
                    "icon-btn self-start"
                  )}
                >
                  <X />
                </Dialog.Close>
              )}
            </div>

            <div className={cn("flex-1 overflow-y-auto px-5 py-5 sm:px-6", "pt-2 sm:pt-2", bodyClassName)}>{children}</div>

            {footer && (
              <div className={cn("flex flex-col-reverse gap-3 px-5 py-4 sm:flex-row sm:justify-end sm:px-6", "sm:pb-6")}>
                {footer}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
