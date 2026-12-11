import { useTranslation } from "react-i18next";
import { AlertTriangle, Loader2, Trash2 } from "@/components/icons";
import { Modal } from "@/components/ui/modal";

const DeleteConfirmModal = ({
  isOpen,
  title = undefined,
  description = undefined,
  loading = false,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();
  return (
    <Modal
      open={isOpen}
      onClose={() => !loading && onClose()}
      title={title || t("taskForms.deleteItem")}
      eyebrow={t("taskForms.destructive")}
      icon={<AlertTriangle className="h-5 w-5" />}
      tone="danger"
      dismissible
      className="sm:max-w-[35rem]"
      footer={
        <>
          <button
            onClick={onClose}
            disabled={loading}
            type="button"
            className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            {t("taskForms.cancel")}
          </button>

          <button
            onClick={onConfirm}
            disabled={loading}
            type="button"
            className="flex h-11 items-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}

            {loading ? t("taskForms.deleting") : t("taskForms.delete")}
          </button>
        </>
      }
    >
      <p className="mb-4 text-sm leading-relaxed text-slate-500">{description || t("taskForms.cannotUndo")}</p>

      <div className="rounded-2xl border border-red-100 bg-red-50 p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />

          <div>
            <p className="text-sm font-semibold text-red-700">
              {t("taskForms.confirmItem")}
            </p>

            <p className="mt-1 text-xs leading-relaxed text-red-600/80">
              {t("taskForms.permanent")}
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default DeleteConfirmModal;
