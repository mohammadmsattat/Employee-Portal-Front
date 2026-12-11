import { useTranslation } from "react-i18next";
import { LeaveIcon } from "@/components/icons";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { useAddLeaveRequestModal } from "@/hooks/Leaves/useAddLeaveRequest";
import { DateField, Field, FileField, FormFooter, TypeChips, inputClass } from "@/components/requests/formKit";
import { typeName } from "@/components/requests/requestText";

const AddLeaveRequestModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const { t } = useTranslation();
  const {
    formData,
    setFormData,
    isSubmitting,
    leaveTypesData,
    isLeaveTypesLoading,
    numberOfDays,
    handleDateSelect,
    handleSubmit,
    isHoliday,
    selectedLeave,
  } = useAddLeaveRequestModal({ isOpen, onClose });

  return (
    <Modal
      soft
      open={isOpen}
      onClose={onClose}
      title={t("requests.form.leaveTitle")}
      icon={<LeaveIcon className="h-5 w-5" />}
      className="sm:max-w-lg"
      footer={<FormFooter onCancel={onClose} onSubmit={handleSubmit} submitting={isSubmitting} />}
    >
      <div className="space-y-4">
        <Field label={t("requests.form.type")}>
          <TypeChips
            loading={isLeaveTypesLoading}
            options={(leaveTypesData?.data ?? []).map((type: any) => ({ id: type._id, label: typeName(t, "leave", type.typeKey) }))}
            value={formData.leaveType}
            onChange={(id) => setFormData((p) => ({ ...p, leaveType: id }))}
          />
          {formData.leaveType && selectedLeave && (
            <p className="mt-2 text-label text-primary">
              {t("requests.form.balance", { left: selectedLeave.remainingDays ?? 0, total: selectedLeave.totalAllowed ?? 0 })}
            </p>
          )}
        </Field>

        <div className="grid grid-cols-2 gap-3">
          {(["startDate", "endDate"] as const).map((field) => (
            <Field key={field} label={t(field === "startDate" ? "requests.form.from" : "requests.form.to")}>
              <DateField value={formData[field]} onSelect={(date) => handleDateSelect(field, date)} isDayOff={isHoliday} />
            </Field>
          ))}
        </div>

        {numberOfDays > 0 && (
          <p className="rounded-2xl bg-secondary px-4 py-3 text-body font-semibold text-primary">
            {t("home.days", { count: numberOfDays })}
          </p>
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
          required={(selectedLeave as any)?.requiresAttachment}
          onChange={(attachment) => setFormData((p) => ({ ...p, attachment }))}
        />
      </div>
    </Modal>
  );
};

export default AddLeaveRequestModal;
