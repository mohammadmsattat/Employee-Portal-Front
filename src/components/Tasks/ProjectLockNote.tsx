import { useTranslation } from "react-i18next";
import { Lock } from "@/components/icons";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ProjectLock = {
  status: string;
  date?: string | null;
  reason?: string;
};

/** Why a project and its tasks are read-only. */
const ProjectLockNote = ({ lock, className }: { lock: ProjectLock; className?: string }) => {
  const { t } = useTranslation();

  return (
    <div role="status" className={cn("flex items-start gap-3 rounded-2xl bg-slate-200 p-4 text-label text-slate-700", className)}>
      <Lock className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">
        <p className="font-semibold">
          {lock.status === "cancelled"
            ? t("projectLock.cancelled", { date: lock.date ? formatDate(lock.date) : "" })
            : t("projectLock.closed")}
        </p>
        {lock.reason && (
          <p className="mt-1 break-words" dir="auto">
            {lock.reason}
          </p>
        )}
      </div>
    </div>
  );
};

export default ProjectLockNote;
