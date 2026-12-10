import { useTranslation } from "react-i18next";
import HomeCard from "./HomeCard";
import { CheckInIcon, MapPin } from "@/components/icons";
import type { LayoutContext } from "@/components/layout/Layout";

type Props = Pick<LayoutContext, "attendance" | "openAttendanceModal"> & { className?: string };

export default function AttendanceCard({ attendance, openAttendanceModal, className }: Props) {
  const { t } = useTranslation();
  const { workedTimeText, summary, todayRecords, mode, isRemoteAttendance, locationLoading, currentLocation, workLocation, isWithinDistance } = attendance;

  // today's hours against the hours required today
  const today = summary?.dailyDetails.find((day) => day.date === todayRecords[0]?.date);
  const progress = today?.requiredHours ? Math.min(today.workedHours / today.requiredHours, 1) : 0;

  // one message at a time, the most useful one
  const location = isRemoteAttendance
    ? { text: "remote", ok: true }
    : locationLoading
      ? { text: "locating", ok: false }
      : !workLocation
        ? { text: "noWorkLocation", ok: false }
        : !currentLocation
          ? { text: "noLocation", ok: false }
          : isWithinDistance
            ? { text: "inRange", ok: true }
            : { text: "outOfRange", ok: false };

  return (
    <HomeCard title={t("home.attendance")} to="/attendance" className={className}>
      <div className="relative mx-auto h-44 w-44">
        <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
          <circle cx="18" cy="18" r="16" fill="none" strokeWidth="2.4" strokeDasharray="0.4 1.6" className="stroke-slate-300" />
          {progress > 0 && (
            <circle cx="18" cy="18" r="16" fill="none" strokeWidth="2.8" strokeLinecap="round" strokeDasharray={`${progress * 100.5} 100.5`} className="stroke-primary" />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span dir="ltr" className="text-[28px] font-light text-foreground">
            {workedTimeText === "--" ? "0h 0m" : workedTimeText}
          </span>
          <span className="text-caption text-muted-foreground">{t("home.workedToday")}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={openAttendanceModal}
        className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-body font-semibold text-white transition hover:bg-portal-hover"
      >
        <CheckInIcon className="h-5 w-5" />
        {t(mode === "Check-in" ? "homePage.checkIn" : "homePage.checkOut")}
      </button>

      <p className={`mt-3 flex items-center justify-center gap-1.5 text-caption ${location.ok || locationLoading ? "text-muted-foreground" : "text-destructive"}`}>
        <MapPin className="h-3.5 w-3.5 shrink-0" />
        {t(`home.location.${location.text}`)}
      </p>
    </HomeCard>
  );
}
