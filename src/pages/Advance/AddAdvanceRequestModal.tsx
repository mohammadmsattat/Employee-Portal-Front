import { useTranslation } from "react-i18next";
import { AdvanceIcon } from "@/components/icons";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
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
    maxMonths,
    handleSubmit,
  } = useAddAdvanceRequestModal({ isOpen, onClose });

  const type = selectedAdvanceType as any;
  const conditions: string[] = [];
  if (type) {
    conditions.push(t("requests.form.conditionLimit", { percent: Number(type.maxPercentageOfSalary) || 100 }));
    if (type.requiresAttachment) conditions.push(t("requests.form.conditionAttachment"));
    if (Number(type.minMonthsAfterJoin) > 0) conditions.push(t("requests.form.conditionService", { months: Number(type.minMonthsAfterJoin) }));
    conditions.push(type.allowInstallments === false ? t("requests.form.conditionAtOnce") : t("requests.form.conditionParts", { months: maxMonths || "" }));
  }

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
            onChange={(id) => setFormData((p) => ({ ...p, advanceTypeId: id, installments: "", split: false }))}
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

        {/* what this type asks for, so nothing is a surprise after Send */}
        <p className="text-caption text-muted-foreground">
          {selectedAdvanceType ? conditions.join(" · ") : t("requests.form.typeFirst")}
        </p>

        {/* parts are a choice: off means the whole amount is taken at once */}
        {selectedAdvanceType && (selectedAdvanceType as any).allowInstallments !== false && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-label font-semibold text-foreground">{t("requests.form.split")}</p>
                <p className="text-caption text-muted-foreground">{t(formData.split ? "requests.form.splitOn" : "requests.form.splitOff")}</p>
              </div>
              <Switch
                checked={formData.split}
                onCheckedChange={(split) => setFormData((p) => ({ ...p, split, installments: split ? p.installments : "" }))}
              />
            </div>
            {formData.split && (
              <Field label={t("requests.form.months")}>
                <input
                  type="number"
                  inputMode="numeric"
                  min={2}
                  max={maxMonths || undefined}
                  value={formData.installments}
                  onChange={(e) => setFormData((p) => ({ ...p, installments: e.target.value }))}
                  className={inputClass}
                />
                {maxMonths > 0 && <p className="mt-1.5 text-caption text-primary">{t("requests.form.monthsMax", { max: maxMonths })}</p>}
              </Field>
            )}
          </div>
        )}

        <Field label={t("requests.form.reason")}>
          <Textarea
            rows={3}
            value={formData.reason}
            onChange={(e) => setFormData((p) => ({ ...p, reason: e.target.value }))}
            className={`${inputClass} h-auto resize-none py-3`}
          />
        </Field>

        {selectedAdvanceType && (
          <FileField
            file={formData.attachment}
            required={(selectedAdvanceType as any)?.requiresAttachment}
            onChange={(attachment) => setFormData((p) => ({ ...p, attachment }))}
          />
        )}
      </div>
    </Modal>
  );
};

export default AddAdvanceRequestModal;
