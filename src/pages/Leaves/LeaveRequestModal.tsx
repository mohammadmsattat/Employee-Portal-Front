import { useTranslation } from "react-i18next";
import { formatDate } from "@/lib/format";
import { CalendarDays, FileText } from "@/components/icons";
import { AttachmentRow, FieldList, FieldRow, RejectionRow, StatusRow } from "@/components/requests/RequestFields";
import { ReviewRequestModal } from "@/components/requests/ReviewRequestModal";

interface LeaveRequestModalProps {
  request: any;
  onClose: () => void;
  onApprove: (req: any) => void;
  onReject: (req: any, reason: string) => void;
  submitting: boolean;
}

const LeaveRequestModal = ({
  request,
  onClose,
  onApprove,
  onReject,
  submitting,
}: LeaveRequestModalProps) => {
  const { t } = useTranslation();

  const calculateDays = (start?: string | Date, end?: string | Date) => {
    if (!start || !end) return 1;
    const s = new Date(start).getTime();
    const e = new Date(end).getTime();
    return Math.max(1, Math.floor((e - s) / (1000 * 60 * 60 * 24)) + 1);
  };

  return (
    <ReviewRequestModal
      title={request?.leaveType?.typeKey || "Leave Request"}
      eyebrow={t("leaveRequestModal.title") || "Leave Request"}
      icon={<FileText className="h-5 w-5" />}
      status={request?.status}
      submitting={submitting}
      onClose={onClose}
      onApprove={() => onApprove(request)}
      onReject={(reason) => onReject(request, reason)}
    >
      <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 ring-1 ring-blue-200/30 backdrop-blur-sm">
        <CalendarDays className="h-3.5 w-3.5" />
        <span>
          {calculateDays(request?.startDate, request?.endDate)}{" "}
          {t("leaveRequestModal.days") || "days"}
        </span>
      </div>

      <FieldList>
        {/* Employee */}
        <FieldRow
          label={t("leaveRequestModal.employee") || "Employee"}
          value={request?.userId?.fullName}
        />

        {/* Leave Type */}
        <FieldRow
          label={t("leaveRequestModal.leaveType") || "Leave Type"}
          value={request?.leaveType?.typeKey}
        />

        {/* Date Range */}
        <FieldRow
          label={
            // t("leaveRequestModal.dateRange") ||
            "Date Range"
          }
          value={`${formatDate(request?.startDate)} - ${formatDate(request?.endDate)}`}
        />

        <StatusRow status={request?.status} />

        {/* Reason */}
        <FieldRow
          label={t("leaveRequestModal.reason") || "Reason"}
          value={request?.reason}
        />

        <RejectionRow status={request?.status} reason={request?.rejectionReason} />

        <AttachmentRow url={request?.attachment} />
      </FieldList>
    </ReviewRequestModal>
  );
};

export default LeaveRequestModal;
