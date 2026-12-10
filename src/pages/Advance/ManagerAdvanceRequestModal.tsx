import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { HandCoins } from "@/components/icons";
import { AttachmentRow, FieldList, FieldRow, StatusRow } from "@/components/requests/RequestFields";
import { ReviewRequestModal } from "@/components/requests/ReviewRequestModal";

interface Props {
  request: any;
  onClose: () => void;
  onApprove: (request: any) => void;
  onReject: (request: any, reason: string) => void;
  submitting: boolean;
}

const ManagerAdvanceRequestModal = ({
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

  return (
    <ReviewRequestModal
      title={request?.advanceTypeId?.typeKey || "Advance Request"}
      eyebrow={t("managerAdvanceRequestModal.title") || "Advance Request"}
      icon={<HandCoins className="h-5 w-5" />}
      status={request?.status}
      submitting={submitting}
      onClose={onClose}
      onApprove={() => onApprove(request)}
      onReject={(reason) => onReject(request, reason)}
    >
      <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 ring-1 ring-blue-200/30 backdrop-blur-sm">
        <HandCoins className="h-3.5 w-3.5" />
        <span>
          {request?.amount || "0"} {t("managerAdvanceRequestModal.amount") || "amount"}
        </span>
      </div>

      <FieldList>
        {/* Employee */}
        <FieldRow
          label={t("managerAdvanceRequestModal.employee") || "Employee"}
          value={request?.userId?.fullName}
        />

        {/* Advance Type */}
        <FieldRow
          label={t("managerAdvanceRequestModal.advanceType") || "Advance Type"}
          value={request?.advanceTypeId?.typeKey}
        />

        {/* Requested At */}
        <FieldRow
          label={t("managerAdvanceRequestModal.requestedAt") || "Requested At"}
          value={safeFormat(request?.createdAt)}
        />

        {/* Amount */}
        <FieldRow
          label={t("managerAdvanceRequestModal.amount") || "Amount"}
          value={request?.amount}
        />

        {/* Reason */}
        <FieldRow
          label={t("managerAdvanceRequestModal.reason") || "Reason"}
          value={request?.reason}
        />

        <StatusRow status={request?.status} />

        <AttachmentRow url={request?.attachment} />
      </FieldList>
    </ReviewRequestModal>
  );
};

export default ManagerAdvanceRequestModal;
