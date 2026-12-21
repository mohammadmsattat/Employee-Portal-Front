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

  // what this type asks for, one row each, so nothing is a surprise after Send
  const rules = type
    ? [
        {
          icon: Wallet,
          label: t("requests.form.ruleLimit"),
          value: t("requests.form.conditionLimit", { percent: Number(type.maxPercentageOfSalary) || 100 }),
          note: maxAmount > 0 ? t("requests.form.maxAmount", { max: money(maxAmount) }) : "",
        },
        {
          icon: FileText,
          label: t("requests.form.ruleDocument"),
          value: t(type.requiresAttachment ? "requests.form.documentNeeded" : "requests.form.documentNotNeeded"),
        },
        ...(Number(type.minMonthsAfterJoin) > 0
          ? [{ icon: Clock, label: t("requests.form.ruleService"), value: t("requests.form.conditionService", { months: Number(type.minMonthsAfterJoin) }) }]
          : []),
        {
          icon: CalendarDays,
          label: t("requests.form.rulePayback"),
          value: canSplit ? t("requests.form.conditionParts", { months: maxMonths || "" }) : t("requests.form.conditionAtOnce"),
        },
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
      <div className="space-y-5">
        <Field label={t("requests.form.type")}>
          <TypeChips
            loading={isAdvanceTypesLoading}
            options={((advanceTypesData?.data ?? []) as any[]).map((item) => ({ id: item._id, label: typeName(t, "advance", item.typeKey) }))}
            value={formData.advanceTypeId}
            onChange={(id) => setFormData((p) => ({ ...p, advanceTypeId: id, installments: "", split: false }))}
          />
        </Field>

        {type ? (
          <div className="rounded-3xl bg-white p-4">
            <p className="mb-2 text-label font-semibold text-foreground">{t("requests.form.rulesTitle")}</p>
            <ul className="divide-y divide-slate-100">
              {rules.map((rule) => (
                <li key={rule.label} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <rule.icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-caption text-muted-foreground">{rule.label}</p>
                    <p className="text-label font-semibold text-foreground">{rule.value}</p>
                    {rule.note && <p className="text-caption text-primary">{rule.note}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="rounded-3xl bg-white/60 p-4 text-label text-muted-foreground">{t("requests.form.typeFirst")}</p>
        )}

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
          <div className="space-y-3 rounded-3xl bg-white p-4">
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
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <p className="text-label font-semibold text-foreground">{t("requests.form.months")}</p>
                {maxMonths >= 2 && maxMonths <= MONTH_BUTTONS ? (
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: maxMonths - 1 }, (_, i) => String(i + 2)).map((value) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={formData.installments === value}
                        onClick={() => setFormData((p) => ({ ...p, installments: value }))}
                        className={cn(
                          "h-10 min-w-10 rounded-full px-4 text-label font-semibold transition",
                          formData.installments === value ? "bg-primary text-white" : "bg-secondary text-foreground hover:bg-slate-200",
                        )}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                ) : (
                  <input
                    type="number"
                    inputMode="numeric"
                    min={2}
                    max={maxMonths || undefined}
                    value={formData.installments}
                    onChange={(e) => setFormData((p) => ({ ...p, installments: e.target.value }))}
                    className={cn(inputClass, "bg-secondary")}
                  />
                )}
                {months >= 2 && amount > 0 && (
                  <p className="text-caption text-primary">
                    {t("requests.form.perMonth", { months, value: money(Math.round((amount / months) * 100) / 100) })}
                  </p>
                )}
              </div>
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
