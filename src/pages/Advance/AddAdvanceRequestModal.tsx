import { useTranslation } from "react-i18next";
import { AdvanceIcon, Clock, FileText, Wallet, CalendarDays } from "@/components/icons";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useAddAdvanceRequestModal } from "@/hooks/Advance/useAddAdvanceRequestModal";
import { Field, FileField, FormFooter, TypeChips, inputClass } from "@/components/requests/formKit";
import { money, typeName } from "@/components/requests/requestText";

// up to this many months the choice is a row of buttons, above it a number box
const MONTH_BUTTONS = 12;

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
  const canSplit = !!type && type.allowInstallments !== false;
  const months = Number(formData.installments) || 0;
  const amount = Number(formData.amount) || 0;

  // what this type asks for, as small tags in one row, so nothing is a surprise after Send
  const rules = type
    ? [
        { icon: Wallet, text: maxAmount > 0 ? t("requests.form.maxAmount", { max: money(maxAmount) }) : t("requests.form.conditionLimit", { percent: Number(type.maxPercentageOfSalary) || 100 }) },
        ...(type.requiresAttachment ? [{ icon: FileText, text: t("requests.form.conditionAttachment") }] : []),
        ...(Number(type.minMonthsAfterJoin) > 0 ? [{ icon: Clock, text: t("requests.form.conditionService", { months: Number(type.minMonthsAfterJoin) }) }] : []),
        { icon: CalendarDays, text: canSplit ? t("requests.form.conditionParts", { months: maxMonths || "" }) : t("requests.form.conditionAtOnce") },
      ]
    : [];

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
      <div className="space-y-3">
        <TypeChips
          loading={isAdvanceTypesLoading}
          options={((advanceTypesData?.data ?? []) as any[]).map((item) => ({ id: item._id, label: typeName(t, "advance", item.typeKey) }))}
          value={formData.advanceTypeId}
          onChange={(id) => setFormData((p) => ({ ...p, advanceTypeId: id, installments: "", split: false }))}
        />

        {type ? (
          <ul className="flex flex-wrap gap-1.5">
            {rules.map((rule) => (
              <li key={rule.text} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-caption font-medium text-foreground">
                <rule.icon className="h-3.5 w-3.5 shrink-0 text-primary" />
                {rule.text}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-caption text-muted-foreground">{t("requests.form.typeFirst")}</p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("requests.form.amount")}>
            <input
              type="number"
              inputMode="decimal"
              min={1}
              value={formData.amount}
              onChange={(e) => setFormData((p) => ({ ...p, amount: e.target.value }))}
              className={inputClass}
            />
          </Field>

          {/* parts are a choice: off means the whole amount is taken at once */}
          {canSplit && (
            <Field label={t("requests.form.split")}>
              <div className="flex h-12 items-center justify-between gap-3 rounded-2xl bg-white px-4">
                <span className="truncate text-label text-muted-foreground">{t(formData.split ? "requests.form.splitOn" : "requests.form.splitOff")}</span>
                <Switch
                  checked={formData.split}
                  onCheckedChange={(split) => setFormData((p) => ({ ...p, split, installments: split ? p.installments : "" }))}
                />
              </div>
            </Field>
          )}
        </div>

        {canSplit && formData.split && (
          <div className="space-y-1.5">
            {maxMonths >= 2 && maxMonths <= MONTH_BUTTONS ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="me-1 text-label font-semibold text-foreground">{t("requests.form.months")}</span>
                {Array.from({ length: maxMonths - 1 }, (_, i) => String(i + 2)).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={formData.installments === value}
                    onClick={() => setFormData((p) => ({ ...p, installments: value }))}
                    className={cn(
                      "h-9 min-w-9 rounded-full px-3 text-label font-semibold transition",
                      formData.installments === value ? "bg-primary text-white" : "bg-white text-foreground hover:bg-secondary",
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            ) : (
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
              </Field>
            )}
            {months >= 2 && amount > 0 && (
              <p className="text-caption text-primary">{t("requests.form.perMonth", { months, value: money(Math.round((amount / months) * 100) / 100) })}</p>
            )}
          </div>
        )}

        <Field label={t("requests.form.reason")}>
          <Textarea
            rows={2}
            value={formData.reason}
            onChange={(e) => setFormData((p) => ({ ...p, reason: e.target.value }))}
            className={`${inputClass} h-auto resize-none py-3`}
          />
        </Field>

        {type && (
          <FileField
            file={formData.attachment}
            required={type.requiresAttachment}
            onChange={(attachment) => setFormData((p) => ({ ...p, attachment }))}
          />
        )}
      </div>
    </Modal>
  );
};

export default AddAdvanceRequestModal;
