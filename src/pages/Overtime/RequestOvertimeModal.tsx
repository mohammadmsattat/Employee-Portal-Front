import { useTranslation } from "react-i18next";
import { OvertimeIcon } from "@/components/icons";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { useAddOvertimeRequestModal } from "@/hooks/Overtime/useAddOvertimeRequestModal";
import { DateField, Field, FileField, FormFooter, TypeChips, inputClass } from "@/components/requests/formKit";
import { typeName } from "@/components/requests/requestText";
import { hoursText } from "@/components/home/dates";

const AddOvertimeRequestModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const { t } = useTranslation();
  const {
    formData,
    setFormData,
    isSubmitting,
    overtimeTypesData,
    isOvertimeTypesLoading,
    handleSubmit,
    selectedOvertime,
    handleDateSelect,
    isHoliday,
  } = useAddOvertimeRequestModal({ isOpen, onClose });

  // some types are only for days off, others only for working days
  const notAllowed = (date: Date) => {
    if (date < new Date()) return true;
    const dayOff = isHoliday(date);
    return (selectedOvertime?.typeKey === "holiday" && !dayOff) || (selectedOvertime?.typeKey === "normal" && dayOff);
  };

  return (
    <Modal
      soft
      open={isOpen}
      onClose={onClose}
      title={t("requests.form.overtimeTitle")}
      icon={<OvertimeIcon className="h-5 w-5" />}
      className="sm:max-w-lg"
      footer={<FormFooter onCancel={onClose} onSubmit={handleSubmit} submitting={isSubmitting} />}
    >
      <div className="space-y-4">
        <Field label={t("requests.form.type")}>
          <TypeChips
            loading={isOvertimeTypesLoading}
            options={(overtimeTypesData?.data ?? []).map((type: any) => ({ id: type._id, label: typeName(t, "overtime", type.typeKey) }))}
            value={formData.overtimeType}
            onChange={(id) => setFormData((p) => ({ ...p, overtimeType: id, workDate: undefined }))}
          />
        </Field>

        <Field label={t("requests.form.date")}>
          {selectedOvertime ? (
            <DateField value={formData.workDate} onSelect={(date) => handleDateSelect("workDate", date as Date)} disabled={notAllowed} />
          ) : (
            <p className="text-label text-muted-foreground">{t("requests.form.typeFirst")}</p>
          )}
        </Field>

        <div className="grid grid-cols-2 gap-3">
          {(["startTime", "endTime"] as const).map((field) => (
            <Field key={field} label={t(field === "startTime" ? "requests.form.from" : "requests.form.to")}>
              <input
                type="time"
                value={formData[field] || ""}
                onChange={(e) => setFormData((p) => ({ ...p, [field]: e.target.value }))}
                className={inputClass}
              />
            </Field>
          ))}
        </div>

        {!!formData.hours && (
          <p className="rounded-2xl bg-secondary px-4 py-3 text-body font-semibold text-primary">{hoursText(formData.hours)}</p>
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
          required={selectedOvertime?.requiresAttachment}
          onChange={(attachment) => setFormData((p) => ({ ...p, attachment }))}
        />
      </div>
    </Modal>
  );
};

export default AddOvertimeRequestModal;
