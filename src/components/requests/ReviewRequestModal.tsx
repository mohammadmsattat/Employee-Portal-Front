import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, XCircle } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";

type ReviewRequestModalProps = {
  title: React.ReactNode;
  eyebrow: React.ReactNode;
  icon: React.ReactNode;
  status?: string;
  submitting: boolean;
  onClose: () => void;
  onApprove: () => void;
  onReject: (reason: string) => void;
  children: React.ReactNode;
};

/** Manager's approve / reject popup for any employee request. */
export const ReviewRequestModal = ({
  title,
  eyebrow,
  icon,
  status,
  submitting,
  onClose,
  onApprove,
  onReject,
  children,
}: ReviewRequestModalProps) => {
  const { t } = useTranslation();
  const [rejectReason, setRejectReason] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      eyebrow={eyebrow}
      icon={icon}
      footer={
        <div className="w-full">
          {status === "pending" && !isRejecting && (
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={onClose}
                className="h-11 w-full rounded-2xl sm:rounded-lg border-slate-200 font-medium text-slate-700 hover:bg-slate-50 sm:w-auto"
              >
                {t("buttons.close") || "Close"}
              </Button>

              <Button
                variant="outline"
                onClick={() => setIsRejecting(true)}
                disabled={submitting}
                className="h-11 w-full rounded-2xl sm:rounded-lg border-red-200 px-6 font-medium text-red-600 hover:bg-red-50 hover:text-red-700 sm:w-auto"
              >
                <XCircle className="mr-2 h-4 w-4" />
                {t("leaveRequestModal.reject") || "Reject"}
              </Button>

              <Button
                className="h-11 w-full rounded-2xl sm:rounded-lg bg-blue-600 px-6 font-medium text-white hover:bg-blue-700 sm:w-auto"
                onClick={onApprove}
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
                  placeholder={t("leaveRequestModal.rejectPlaceholder") || "Enter rejection reason..."}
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
                  onClick={() => onReject(rejectReason)}
                  disabled={submitting || !rejectReason.trim()}
                  className="h-11 w-full rounded-2xl sm:rounded-lg border-red-200 px-6 font-medium text-red-600 hover:bg-red-50 hover:text-red-700 sm:w-auto"
                >
                  {t("leaveRequestModal.submitRejection") || "Submit Rejection"}
                </Button>
              </div>
            </div>
          )}

          {status !== "pending" && !isRejecting && (
            <div className="flex justify-end">
              <Button
                variant="outline"
                onClick={onClose}
                className="h-11 rounded-2xl sm:rounded-lg border-slate-200 font-medium text-slate-700 hover:bg-slate-50 sm:w-auto"
              >
                {t("buttons.close") || "Close"}
              </Button>
            </div>
          )}
        </div>
      }
    >
      {children}
    </Modal>
  );
};
