import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { formatDate } from "@/lib/format";
import { TimerReset } from "@/components/icons";
import { AttachmentRow, FieldList, FieldRow, RejectionRow, StatusRow } from "@/components/requests/RequestFields";
import { ReviewRequestModal } from "@/components/requests/ReviewRequestModal";

interface Props {
  request: any;
  onClose: () => void;
  onApprove: (request: any) => void;
  onReject: (request: any, reason: string) => void;
  submitting: boolean;
}

const ManagerOvertimeRequestModal = ({
  request,
  onClose,
  onApprove,
  onReject,
  submitting,
}: Props) => {
  const { t } = useTranslation();

  if (!request) return null;

  const safeFormat = (date: string) => {
    if (!date) return "-";
    const parsed = new Date(date);
    if (isNaN(parsed.getTime())) return "-";
    return format(parsed, "PPP p");
  };

  const calculateHours = (start: string, end: string) => {
    if (!start || !end) return "-";
    const s = new Date(start);
    const e = new Date(end);
    if (isNaN(s.getTime()) || isNaN(e.getTime())) return "-";

    const diff = (e.getTime() - s.getTime()) / (1000 * 60 * 60);
    return diff > 0 ? diff.toFixed(2) : "-";
  };

  return (
    <ReviewRequestModal
      title={request?.overtimeTypeId?.typeKey || "Overtime Request"}
      eyebrow={t("managerOvertimeRequestModal.title") || "Overtime Request"}
      icon={<TimerReset className="h-5 w-5" />}
      status={request?.status}
      submitting={submitting}
      onClose={onClose}
      onApprove={() => onApprove(request)}
      onReject={(reason) => onReject(request, reason)}
    >
      <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 ring-1 ring-blue-200/30 backdrop-blur-sm">
        <TimerReset className="h-3.5 w-3.5" />
        <span>
          {request?.hours || calculateHours(request?.startTime, request?.endTime) || "0"} hours
        </span>
      </div>

      <FieldList>
        {/* Employee */}
        <FieldRow
          label={t("managerOvertimeRequestModal.employee") || "Employee"}
          value={request?.userId?.fullName}
        />

        {/* Overtime Type */}
        <FieldRow
          label={t("managerOvertimeRequestModal.overtimeType") || "Overtime Type"}
          value={request?.overtimeTypeId?.typeKey}
        />

        {/* Work Date */}
        <FieldRow
          label={t("managerOvertimeRequestModal.workDate") || "Work Date"}
          value={formatDate(request?.workDate)}
        />

        {/* Start Time */}
        <FieldRow
          label={t("managerOvertimeRequestModal.startTime") || "Start Time"}
          value={request?.startTime ? format(new Date(request.startTime), "hh:mm a") : "-"}
        />

        {/* End Time */}
        <FieldRow
          label={t("managerOvertimeRequestModal.endTime") || "End Time"}
          value={request?.endTime ? format(new Date(request.endTime), "hh:mm a") : "-"}
        />

        {/* Total Hours */}
        <FieldRow
          label={t("managerOvertimeRequestModal.totalHours") || "Total Hours"}
          value={request?.hours || calculateHours(request?.startTime, request?.endTime) || "-"}
        />

        {/* Reason */}
        <FieldRow
          label={t("managerOvertimeRequestModal.reason") || "Reason"}
          value={request?.reason}
        />

        <StatusRow status={request?.status} />

        <RejectionRow status={request?.status} reason={request?.rejectionReason} />

        <AttachmentRow url={request?.attachment} />
      </FieldList>
    </ReviewRequestModal>
  );
};

export default ManagerOvertimeRequestModal;
