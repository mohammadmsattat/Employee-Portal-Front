// Today's work time with the check-in button.
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import HomeCard from "./HomeCard";
import { dayKey } from "./dates";
import { AttendanceIcon, CheckInIcon, MapPin } from "@/components/icons";
import type { LayoutContext } from "@/components/layout/Layout";

type Props = Pick<LayoutContext, "attendance" | "openAttendanceModal"> & { className?: string };

export default function AttendanceCard({ attendance, openAttendanceModal, className }: Props) {
  const { t } = useTranslation();
  const { summary, mode, isRemoteAttendance, locationLoading, currentLocation, workLocation, isWithinDistance } = attendance;

  // today's hours against the hours required today
  const today = summary?.dailyDetails.find((day) => day.date === dayKey(new Date()));
  const minutes = Math.round((today?.workedHours ?? 0) * 60);
  const clock = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  const progress = today?.requiredHours ? Math.min(today.workedHours / today.requiredHours, 1) : 0;

  // one message at a time, the most useful one
  const location = isRemoteAttendance
    ? { text: "remote", ok: true }
    : locationLoading
      ? { text: "locating", ok: true }
      : !workLocation
        ? { text: "noWorkLocation", ok: false }
        : !currentLocation
          ? { text: "noLocation", ok: false }
          : isWithinDistance
            ? { text: "inRange", ok: true }
            : { text: "outOfRange", ok: false };

  const action = t(mode === "Check-in" ? "homePage.checkIn" : "homePage.checkOut");

  return (
    <HomeCard title={t("home.attendance")} to="/attendance" className={className}>
      <div className="relative mx-auto h-48 w-48">
        <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
          <circle cx="18" cy="18" r="16.2" fill="none" strokeWidth="2" strokeDasharray="0.35 1.35" className="stroke-slate-400/70" />
          {progress > 0 && (
            <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${progress * 100.5} 100.5`} className="stroke-primary" />
          )}
        </svg>
        <div className="absolute inset-5 flex flex-col items-center justify-center rounded-full bg-white/80">
          <span dir="ltr" className="text-[34px] font-light leading-none text-foreground">{clock}</span>
          <span className="mt-1 text-caption text-muted-foreground">{t("home.workTime")}</span>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <button
          type="button"
          onClick={openAttendanceModal}
          className="flex h-12 items-center gap-2 rounded-full bg-primary px-5 text-label font-semibold text-white shadow-[0_10px_20px_rgba(10,102,232,0.28)] transition hover:bg-portal-hover"
        >
          <CheckInIcon className="h-5 w-5" />
          {action}
        </button>
        <Link
          to="/attendance"
          aria-label={t("navigation.attendance")}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-foreground transition hover:text-primary"
        >
          <AttendanceIcon className="h-5 w-5" />
        </Link>
      </div>

      <p className={`mt-3 flex items-center gap-1.5 text-caption ${location.ok ? "text-muted-foreground" : "text-destructive"}`}>
        <MapPin className="h-3.5 w-3.5 shrink-0" />
        {t(`home.location.${location.text}`)}
      </p>
    </HomeCard>
  );
}
