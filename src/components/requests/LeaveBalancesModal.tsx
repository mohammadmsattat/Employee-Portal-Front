// What is left of every leave type, opened from the "leave days left" number.
import { useTranslation } from "react-i18next";
import { LeaveIcon } from "@/components/icons";
import { Empty } from "@/components/home/HomeCard";
import { Modal } from "@/components/ui/modal";
import type { LeaveBalance } from "@/lib/leaveBalance";
import { typeName } from "./requestText";

export const LeaveBalancesModal = ({ balances, onClose }: { balances: LeaveBalance[]; onClose: () => void }) => {
  const { t } = useTranslation();

  return (
    <Modal
      soft open onClose={onClose} dismissible title={t("requests.balancesTitle")} icon={<LeaveIcon className="h-5 w-5" />} className="sm:max-w-md">
      {balances.length ? (
        <ul className="space-y-2">
          {balances.map((balance) => (
            <li key={balance._id} className="rounded-2xl bg-white px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-body font-semibold text-foreground">{typeName(t, "leave", balance.typeKey)}</span>
                <span className="shrink-0 text-label text-muted-foreground">
                  {t("requests.form.balance", { left: balance.remainingDays, total: balance.totalAllowed })}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-brand animate-bar ltr:origin-left rtl:origin-right"
                  style={{ width: `${balance.totalAllowed ? Math.max(0, balance.remainingDays / balance.totalAllowed) * 100 : 0}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty text={t("home.noLeave")} />
      )}
    </Modal>
  );
};
