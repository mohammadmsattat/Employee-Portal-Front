import { useTranslation } from "react-i18next";
import HomeCard, { Empty } from "./HomeCard";
import type { LeaveBalance } from "@/lib/leaveBalance";

export default function LeaveCard({ balances, className }: { balances: LeaveBalance[]; className?: string }) {
  const { t } = useTranslation();
  const annual = balances.find((leave) => leave.typeKey === "annual");
  const others = balances.filter((leave) => leave !== annual && leave.totalAllowed > 0);

  return (
    <HomeCard
      title={t("home.leaveBalance")}
      to="/requests?kind=leave"
      id="leave"
      more={others.length ? (
      <ul className="max-h-40 space-y-1 overflow-y-auto">
        {others.map((leave) => (
          <li key={leave._id} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2.5">
            <span className="truncate text-label font-medium text-foreground">
              {t(`home.leaveTypes.${leave.typeKey}`, leave.typeKey)}
            </span>
            <span dir="ltr" className="shrink-0 text-label text-muted-foreground">
              {leave.remainingDays} / {leave.totalAllowed}
            </span>
          </li>
        ))}
      </ul>
      ) : undefined}
      className={className}
    >
      {!balances.length && <Empty text={t("home.noLeave")} />}

      {annual && (
        <>
          <div className="flex items-baseline gap-2">
            <span className="text-[56px] font-light leading-none text-foreground">{annual.remainingDays}</span>
            <span className="text-label text-muted-foreground">
              {t("home.annualDaysLeft", { total: annual.totalAllowed })}
            </span>
          </div>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-brand animate-bar ltr:origin-left rtl:origin-right"
              style={{ width: `${annual.totalAllowed ? (annual.remainingDays / annual.totalAllowed) * 100 : 0}%` }}
            />
          </div>
        </>
      )}

    </HomeCard>
  );
}
