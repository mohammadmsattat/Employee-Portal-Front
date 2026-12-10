// Label/value rows shared by the leave, advance and overtime popups.
import { Paperclip } from "@/components/icons";
import { useTranslation } from "react-i18next";
import StatusBadge from "@/components/portal/StatusBadge";

export const FieldList = ({ children }: { children: React.ReactNode }) => (
  <div className="space-y-2 sm:space-y-0 px-4 sm:border sm:rounded-lg sm:border-slate-200">{children}</div>
);

const Row = ({ label, children }: { label: React.ReactNode; children: React.ReactNode }) => (
  <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-3 sm:flex sm:w-full sm:items-start sm:border-0 sm:border-b sm:border-gray-100 sm:bg-transparent sm:px-0">
    <div className="mb-1 text-xs font-medium uppercase text-gray-500 sm:mb-0 sm:w-1/3 sm:text-sm sm:normal-case">
      {label}
    </div>
    <div className="sm:w-2/3">{children}</div>
  </div>
);

export const FieldRow = ({ label, value }: { label: React.ReactNode; value: React.ReactNode }) => (
  <Row label={label}>
    <div className="break-words text-sm font-medium text-gray-800 sm:font-normal">{value || "-"}</div>
  </Row>
);

export const StatusRow = ({ status }: { status: React.ComponentProps<typeof StatusBadge>["status"] }) => {
  const { t } = useTranslation();
  return (
    <Row label={t("leaveRequestModal.status") || "Status"}>
      <StatusBadge status={status} />
    </Row>
  );
};

export const AttachmentRow = ({ url }: { url?: string }) => {
  const { t } = useTranslation();
  if (!url) return null;
  return (
    <Row label={t("leaveRequestModal.attachment") || "Attachment"}>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 transition hover:text-blue-700"
      >
        <Paperclip className="h-4 w-4" />
        {t("leaveRequestModal.viewFile") || "View File"}
      </a>
    </Row>
  );
};

export const RejectionRow = ({ status, reason }: { status?: string; reason?: string }) => {
  const { t } = useTranslation();
  if (status !== "rejected" || !reason) return null;
  return (
    <div className="rounded-lg border border-red-100 bg-red-50/70 px-3 py-3 sm:flex sm:w-full sm:items-start sm:border-0 sm:border-b sm:border-red-100 sm:bg-transparent sm:px-0">
      <div className="mb-1 text-xs font-medium uppercase text-red-500 sm:mb-0 sm:w-1/3 sm:text-sm sm:normal-case">
        {t("leaveRequestModal.rejectionReason") || "Rejection Reason"}
      </div>
      <div className="break-words text-sm font-medium text-red-600 sm:w-2/3 sm:font-normal">
        {reason}
      </div>
    </div>
  );
};
