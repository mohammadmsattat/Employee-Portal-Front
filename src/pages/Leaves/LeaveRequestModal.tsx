import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import StatusBadge from "@/components/portal/StatusBadge";
import { useTranslation } from "react-i18next";
import {
  CalendarDays,
  CheckCircle2,
  FileText,
  Paperclip,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import { formatDate } from "@/lib/format";
import { Modal } from "@/components/ui/modal";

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

  const [rejectReason, setRejectReason] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);

  const calculateDays = (start?: string | Date, end?: string | Date) => {
    if (!start || !end) return 1;
    const s = new Date(start).getTime();
    const e = new Date(end).getTime();
    return Math.max(1, Math.floor((e - s) / (1000 * 60 * 60 * 24)) + 1);
  };

  const handleRejectClick = () => setIsRejecting(true);
  const submitRejection = () => onReject(request, rejectReason);

  // FieldRow with table-like design (same as old but with new styling)
  const FieldRow = ({ label, value }: { label: string; value: any }) => (
    <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-3 sm:flex sm:w-full sm:items-start sm:border-0 sm:border-b sm:border-gray-100 sm:bg-transparent sm:px-0">
      <div className="mb-1 text-xs font-medium uppercase text-slate-500 sm:mb-0 sm:w-1/3 sm:text-sm sm:normal-case">
        {label}
      </div>
      <div className="break-words text-sm font-medium text-gray-800 sm:w-2/3 sm:font-normal">
        {value || "-"}
      </div>
    </div>
  );

  return (
    <Modal
      open
      onClose={onClose}
      title={request?.leaveType?.typeKey || "Leave Request"}
      eyebrow={t("leaveRequestModal.title") || "Leave Request"}
      icon={<FileText className="h-5 w-5" />}
      footer={
        <div className="w-full">
          {request?.status === "pending" && !isRejecting && (
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={onClose}
                className="h-11 w-full rounded-2xl sm:rounded-lg border-slate-200 font-medium text-slate-700 hover:bg-slate-50 sm:w-auto"
              >
                {
                  // t("buttons.close") ||
                  "Close"
                }
              </Button>

              <Button
                variant="outline"
                onClick={handleRejectClick}
                disabled={submitting}
                className="h-11 w-full rounded-2xl sm:rounded-lg border-red-200 px-6 font-medium text-red-600 hover:bg-red-50 hover:text-red-700 sm:w-auto"
              >
                <XCircle className="mr-2 h-4 w-4" />
                {t("leaveRequestModal.reject") || "Reject"}
              </Button>

              <Button
                className="h-11 w-full rounded-2xl sm:rounded-lg bg-blue-600 px-6 font-medium text-white hover:bg-blue-700 sm:w-auto"
                onClick={() => onApprove(request)}
                disabled={submitting}
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                {t("leaveRequestModal.approve") || "Approve"}
              </Button>
            </div>
          )}

          {isRejecting && (
            <div className="space-y-3">
              <div>
                <Label className="mb-1.5 block text-sm font-medium text-slate-700">
                  {t("leaveRequestModal.rejectionReason") || "Rejection Reason"}
                  <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  placeholder={
                    t("leaveRequestModal.rejectPlaceholder") ||
                    "Enter rejection reason..."
                  }
                  className="min-h-[80px] resize-none rounded-xl border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-blue-500"
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                />
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button
                  variant="outline"
                  onClick={() => setIsRejecting(false)}
                  disabled={submitting}
                  className="h-11 w-full rounded-2xl sm:rounded-lg border-slate-200 font-medium text-slate-700 hover:bg-slate-50 sm:w-auto"
                >
                  {t("buttons.cancel") || "Cancel"}
                </Button>

               <Button
  variant="outline"
  onClick={submitRejection}
  disabled={submitting || !rejectReason.trim()}
  className="h-11 w-full rounded-2xl sm:rounded-lg border-red-200 px-6 font-medium text-red-600 hover:bg-red-50 hover:text-red-700 sm:w-auto"
>
  {t("leaveRequestModal.submitRejection") || "Submit Rejection"}
</Button>
              </div>
            </div>
          )}

          {request?.status !== "pending" && !isRejecting && (
            <div className="flex justify-end">
              <Button
                variant="outline"
                onClick={onClose}
                className="h-11 rounded-2xl sm:rounded-lg border-slate-200 font-medium text-slate-700 hover:bg-slate-50 sm:w-auto"
              >
                {
                  // t("buttons.close") ||
                  "Close"
                }
              </Button>
            </div>
          )}
        </div>
      }
    >
      <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 ring-1 ring-blue-200/30 backdrop-blur-sm">
        <CalendarDays className="h-3.5 w-3.5" />
        <span>
          {calculateDays(request?.startDate, request?.endDate)}{" "}
          {t("leaveRequestModal.days") || "days"}
        </span>
      </div>

      <div className="space-y-2 sm:space-y-0 px-4 sm:border sm:rounded-lg sm:border-slate-200">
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

        {/* Status */}
        <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-3 sm:flex sm:w-full sm:items-start sm:border-0 sm:border-b sm:border-gray-100 sm:bg-transparent sm:px-0">
          <div className="mb-1 text-xs font-medium uppercase text-gray-500 sm:mb-0 sm:w-1/3 sm:text-sm sm:normal-case">
            {t("leaveRequestModal.status") || "Status"}
          </div>
          <div className="sm:w-2/3">
            <StatusBadge status={request?.status} />
          </div>
        </div>

        {/* Reason */}
        <FieldRow
          label={t("leaveRequestModal.reason") || "Reason"}
          value={request?.reason}
        />

        {/* Rejection Reason */}
        {request?.status === "rejected" && request?.rejectionReason && (
          <div className="rounded-lg border border-red-100 bg-red-50/70 px-3 py-3 sm:flex sm:w-full sm:items-start sm:border-0 sm:border-b sm:border-red-100 sm:bg-transparent sm:px-0">
            <div className="mb-1 text-xs font-medium uppercase text-red-500 sm:mb-0 sm:w-1/3 sm:text-sm sm:normal-case">
              {t("leaveRequestModal.rejectionReason") || "Rejection Reason"}
            </div>
            <div className="break-words text-sm font-medium text-red-600 sm:w-2/3 sm:font-normal">
              {request.rejectionReason}
            </div>
          </div>
        )}

        {/* Attachment */}
        {request?.attachment && (
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-3 sm:flex sm:w-full sm:items-start sm:border-0 sm:border-b sm:border-gray-100 sm:bg-transparent sm:px-0">
            <div className="mb-1 text-xs font-medium uppercase text-gray-500 sm:mb-0 sm:w-1/3 sm:text-sm sm:normal-case">
              {t("leaveRequestModal.attachment") || "Attachment"}
            </div>
            <div className="sm:w-2/3">
              <a
                href={request.attachment}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 transition hover:text-blue-700"
              >
                <Paperclip className="h-4 w-4" />
                {t("leaveRequestModal.viewFile") || "View File"}
              </a>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default LeaveRequestModal;
