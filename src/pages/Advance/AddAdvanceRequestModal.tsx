import { useTranslation } from "react-i18next";
import { AdvanceIcon } from "@/components/icons";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { useAddAdvanceRequestModal } from "@/hooks/Advance/useAddAdvanceRequestModal";
import { Field, FileField, FormFooter, TypeChips, inputClass } from "@/components/requests/formKit";
import { money, typeName } from "@/components/requests/requestText";

const AddAdvanceRequestModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const { t } = useTranslation();
  const {
    formData,
    setFormData,
    isSubmitting,
    advanceTypesData,
    isAdvanceTypesLoading,
    selectedAdvanceType,
    maxAmount,
    handleSubmit,
  } = useAddAdvanceRequestModal({ isOpen, onClose });

  return (
    <Modal
      soft
      open={isOpen}
      onClose={onClose}
      title={t("requests.form.advanceTitle")}
      icon={<AdvanceIcon className="h-5 w-5" />}
      className="sm:max-w-lg"
      footer={<FormFooter onCancel={onClose} onSubmit={handleSubmit} submitting={isSubmitting} />}
    >
      <div className="space-y-4">
        <Field label={t("requests.form.type")}>
          <TypeChips
            loading={isAdvanceTypesLoading}
            options={((advanceTypesData?.data ?? []) as any[]).map((type) => ({ id: type._id, label: typeName(t, "advance", type.typeKey) }))}
            value={formData.advanceTypeId}
            onChange={(id) => setFormData((p) => ({ ...p, advanceTypeId: id, installments: "" }))}
          />
        </Field>

        <Field label={t("requests.form.amount")}>
          <input
            type="number"
            inputMode="decimal"
            min={1}
            value={formData.amount}
            onChange={(e) => setFormData((p) => ({ ...p, amount: e.target.value }))}
            className={inputClass}
          />
          {maxAmount > 0 && <p className="mt-1.5 text-caption text-primary">{t("requests.form.maxAmount", { max: money(maxAmount) })}</p>}
        </Field>

        {/* only types that can be paid back in parts ask for it */}
        {selectedAdvanceType && (selectedAdvanceType as any).allowInstallments !== false && (
          <Field label={t("requests.form.installments")} optional>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={formData.installments}
              onChange={(e) => setFormData((p) => ({ ...p, installments: e.target.value }))}
              className={inputClass}
            />
          </Field>
        )}

        <Field label={t("requests.form.reason")}>
          <Textarea
            rows={3}
            value={formData.reason}
            onChange={(e) => setFormData((p) => ({ ...p, reason: e.target.value }))}
            className={`${inputClass} h-auto resize-none py-3`}
          />
        </Field>

        <FileField
          file={formData.attachment}
          required={(selectedAdvanceType as any)?.requiresAttachment}
          onChange={(attachment) => setFormData((p) => ({ ...p, attachment }))}
        />
      </div>
    </Modal>
  );
};

export default AddAdvanceRequestModal;
