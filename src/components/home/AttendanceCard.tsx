// Today's work time with the check-in button.
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import HomeCard, { useIsPhone } from "./HomeCard";
import { hoursText, shortTime } from "./dates";
import { locationState } from "@/components/attendance/locationState";
import { AttendanceTimes } from "@/components/attendance/AttendanceTimes";
import { CheckInIcon, MapPin } from "@/components/icons";
import type { LayoutContext } from "@/components/layout/Layout";

type Props = Pick<LayoutContext, "attendance" | "openAttendanceModal"> & {
  className?: string;
  /** On the attendance page: today's times instead of the links to that page. */
  detailed?: boolean;
};

export default function AttendanceCard({ attendance, openAttendanceModal, className, detailed }: Props) {
  const { t } = useTranslation();
  const { summary, mode } = attendance;
  const phone = useIsPhone();

  // redraw every second while checked in
  const running = mode === "Check-out";
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setTick((n) => n + 1), detailed ? 1000 : 15000);
    return () => window.clearInterval(timer);
  }, [running, detailed]);

  // this shift's hours against the hours required (a night shift started yesterday)
  const today = summary?.dailyDetails.find((day) => day.date === attendance.shiftDate);
  const workedHours = (running ? attendance.getDayDetails(attendance.shiftDate)?.workedHours : today?.workedHours) ?? 0;
  const seconds = Math.floor(workedHours * 3600 + 0.001);
  const clock = [seconds / 3600, (seconds / 60) % 60, seconds % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");
  const shortClock = clock.slice(0, 5);
  const progress = today?.requiredHours ? Math.min(workedHours / today.requiredHours, 1) : 0;

  const location = locationState(attendance);

  const action = t(mode === "Check-in" ? "attendance.actions.checkIn" : "attendance.actions.checkOut");

  const ring = (
    <div className="relative mx-auto h-40 w-40 [container-type:inline-size]">
      <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
        <circle cx="18" cy="18" r="16.2" fill="none" strokeWidth="2" strokeDasharray="0.35 1.35" className="stroke-slate-400/70" />
        {progress > 0 && (
          <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${progress * 100.5} 100.5`} className="stroke-primary" />
        )}
      </svg>
      <div className="absolute inset-[12%] flex flex-col items-center justify-center rounded-full bg-white/80">
        <span dir="ltr" className="text-[clamp(12px,14cqw,30px)] font-light tabular-nums leading-none text-foreground">{clock}</span>
        <span className="mt-1 text-[clamp(10px,7cqw,13px)] leading-none text-muted-foreground">{t("attendance.workTime")}</span>
      </div>
    </div>
  );

  const percent = Math.round(progress * 100);
  const smallRing = (
    <div className={`relative shrink-0 ${phone ? "h-14 w-14" : "h-24 w-24"}`}>
      <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
        <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" className="stroke-primary/10" />
        {progress > 0 && (
          <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${progress * 100.5} 100.5`} className="stroke-primary" />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`font-semibold leading-none text-foreground ${phone ? "text-label" : "text-section"}`}><bdi>{percent}%</bdi></span>
        {today?.requiredHours && !phone ? (
          <span className="mt-1 text-caption leading-none text-muted-foreground"><bdi>{hoursText(today.requiredHours)}</bdi></span>
        ) : null}
      </div>
    </div>
  );

  const times = (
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
  );

  const place = (
    <p className={`flex items-center gap-1.5 text-caption ${detailed ? "justify-center " : ""}${location.ok ? "text-muted-foreground" : "text-destructive"}`}>
      <MapPin className="h-3.5 w-3.5 shrink-0" />
      {t(location.key)}
    </p>
  );

  // the attendance page on a phone: time, ring, today's check-ins. Check in is in the bottom bar.
  if (detailed && phone) {
    return (
      <HomeCard title={t("attendance.today")} className={className}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span dir="ltr" className="block text-[34px] font-light tabular-nums leading-none text-foreground">{shortClock}</span>
            <span className="mt-1.5 block text-caption text-muted-foreground">{t("attendance.workTime")}</span>
          </div>
          {smallRing}
        </div>
        <div className="mt-3 [&>div]:items-start">{times}</div>
        {!location.ok && <div className="mt-3">{place}</div>}
      </HomeCard>
    );
  }

  // the attendance page: the full picture at once
  if (detailed) {
    return (
      <HomeCard title={t("attendance.today")} className={className}>
        {ring}
        <div className="mt-4">{times}</div>
        <div className="mt-auto flex justify-center pt-4">
          <button
            type="button"
            onClick={openAttendanceModal}
            className="flex h-12 items-center gap-2 rounded-full bg-primary px-5 text-label font-semibold text-white shadow-pill transition hover:bg-portal-hover"
          >
            <CheckInIcon className="h-5 w-5" />
            {action}
          </button>
        </div>
        <div className="mt-3">{place}</div>
      </HomeCard>
    );
  }

  // phone: the time and today's progress. Check in is in the bottom bar.
  if (phone) {
    return (
      <HomeCard title={t("attendance.timeTracker")} to="/attendance" className={cn("max-md:!bg-white", className)}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span dir="ltr" className="block text-[34px] font-light tabular-nums leading-none text-foreground">{shortClock}</span>
            <span className="mt-1.5 block text-caption text-muted-foreground">{t("attendance.workTime")}</span>
          </div>
          {smallRing}
        </div>
        {!location.ok && <div className="mt-3">{place}</div>}
      </HomeCard>
    );
  }

  // home: the time and the button. Open it for the ring and today's check-ins.
  return (
    <HomeCard
      title={t("attendance.timeTracker")}
      to="/attendance"
      id="attendance"
      more={
        <div className="flex items-center gap-4">
          {smallRing}
          <div className="min-w-0 flex-1">{times}</div>
        </div>
      }
      className={className}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <span dir="ltr" className="block text-[28px] font-light md:text-[34px] tabular-nums leading-none text-foreground">{shortClock}</span>
          <span className="mt-1 block text-caption text-muted-foreground">{t("attendance.workTime")}</span>
        </div>
        <button
          type="button"
          onClick={openAttendanceModal}
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-white shadow-pill transition hover:bg-portal-hover"
        >
          <CheckInIcon className="h-4 w-4" />
          {action}
        </button>
      </div>
      {!location.ok && <div className="mt-3">{place}</div>}
    </HomeCard>
  );
}
