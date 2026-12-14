// Today's work time with the check-in button.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import HomeCard from "./HomeCard";
import { shortTime } from "./dates";
import { locationState } from "@/components/attendance/locationState";
import { AttendanceTimes } from "@/components/attendance/AttendanceTimes";
import { AttendanceIcon, CheckInIcon, MapPin } from "@/components/icons";
import type { LayoutContext } from "@/components/layout/Layout";

type Props = Pick<LayoutContext, "attendance" | "openAttendanceModal"> & {
  className?: string;
  /** On the attendance page: today's times instead of the links to that page. */
  detailed?: boolean;
};

export default function AttendanceCard({ attendance, openAttendanceModal, className, detailed }: Props) {
  const { t } = useTranslation();
  const { summary, mode } = attendance;

  // redraw every second while checked in
  const running = mode === "Check-out";
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setTick((n) => n + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  // this shift's hours against the hours required (a night shift started yesterday)
  const today = summary?.dailyDetails.find((day) => day.date === attendance.shiftDate);
  const workedHours = (running ? attendance.getDayDetails(attendance.shiftDate)?.workedHours : today?.workedHours) ?? 0;
  const seconds = Math.floor(workedHours * 3600 + 0.001);
  const clock = [seconds / 3600, (seconds / 60) % 60, seconds % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");
  const progress = today?.requiredHours ? Math.min(workedHours / today.requiredHours, 1) : 0;

  const location = locationState(attendance);

  const action = t(mode === "Check-in" ? "attendance.actions.checkIn" : "attendance.actions.checkOut");

  return (
    <HomeCard
      title={t(detailed ? "attendance.today" : "attendance.timeTracker")}
      to={detailed ? undefined : "/attendance"}
      id="attendance"
      more={
        detailed ? undefined : (
          <div className="flex flex-col items-center gap-2">
            {attendance.todayRecords.length ? (
              <AttendanceTimes logs={attendance.todayRecords} />
            ) : (
              <p className="py-1 text-label text-muted-foreground">{t("attendance.noPunchesToday")}</p>
            )}
            {today?.late && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-caption font-semibold text-amber-700">
                {t("attendance.status.late", { time: shortTime(today.lateMinutes) })}
              </span>
            )}
          </div>
        )
      }
      className={className}
    >
      <div className="relative mx-auto h-48 w-48">
        <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
          <circle cx="18" cy="18" r="16.2" fill="none" strokeWidth="2" strokeDasharray="0.35 1.35" className="stroke-slate-400/70" />
          {progress > 0 && (
            <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${progress * 100.5} 100.5`} className="stroke-primary" />
          )}
        </svg>
        <div className="absolute inset-5 flex flex-col items-center justify-center rounded-full bg-white/80">
          <span dir="ltr" className="text-[30px] font-light tabular-nums leading-none text-foreground">{clock}</span>
          <span className="mt-1 text-caption text-muted-foreground">{t("attendance.workTime")}</span>
        </div>
      </div>

      {detailed && (
        <div className="mt-4 flex flex-col items-center gap-2">
          <AttendanceTimes logs={attendance.todayRecords} />
          {today?.late && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-caption font-semibold text-amber-700">
              {t("attendance.status.late", { time: shortTime(today.lateMinutes) })}
            </span>
          )}
        </div>
      )}

      <div className={`mt-auto flex items-center gap-3 pt-4 ${detailed ? "justify-center" : "justify-between"}`}>
        <button
          type="button"
          onClick={openAttendanceModal}
          className="flex h-12 items-center gap-2 rounded-full bg-primary px-5 text-label font-semibold text-white shadow-pill transition hover:bg-portal-hover"
        >
          <CheckInIcon className="h-5 w-5" />
          {action}
        </button>
        {!detailed && (
          <Link
            to="/attendance"
            aria-label={t("navigation.attendance")}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-foreground transition hover:text-primary"
          >
            <AttendanceIcon className="h-5 w-5" />
          </Link>
        )}
      </div>

      <p className={`mt-3 flex items-center gap-1.5 text-caption ${detailed ? "justify-center " : ""}${location.ok ? "text-muted-foreground" : "text-destructive"}`}>
        <MapPin className="h-3.5 w-3.5 shrink-0" />
        {t(location.key)}
      </p>
    </HomeCard>
  );
}
