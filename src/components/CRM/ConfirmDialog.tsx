import { useTranslation } from "react-i18next";
import { Loader2 } from "@/components/icons";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// One confirmation window for the project's main actions
export default function ConfirmDialog({
  open,
  title,
  message,
  busy = false,
  disabled = false,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  busy?: boolean;
  disabled?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t, i18n } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && onClose()}>
      <DialogContent dir={i18n.dir()} className="max-w-sm rounded-[28px] p-6">
        <DialogHeader>
          <DialogTitle className="text-section font-semibold">{title}</DialogTitle>
          <DialogDescription className="text-body text-slate-600">{message}</DialogDescription>
        </DialogHeader>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="min-h-10 rounded-full bg-slate-100 px-4 text-label font-semibold text-foreground hover:bg-slate-200 disabled:opacity-50"
          >
            {t("projectDetails.cancel")}
          </button>
          <button
            type="button"
            disabled={busy || disabled}
            onClick={onConfirm}
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-5 text-label font-semibold text-white hover:bg-portal-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("stageTransition.confirm")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
