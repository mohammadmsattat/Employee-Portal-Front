// The attendance page on a phone: hours of the month with the month pill, three colour pills, and today in a dark card.
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { hoursText } from "@/components/home/dates";
import { ChevronLeft, ChevronRight, MapPin } from "@/components/icons";
import { locationState } from "./locationState";
import { AttendanceTimes } from "./AttendanceTimes";
import type { AttendanceSummary } from "@/lib/attendanceCalculator";
import type { LayoutContext } from "@/components/layout/Layout";

type Props = {
  month: Date;
  onChange: (month: Date) => void;
  summary: AttendanceSummary | null;
  today: string;
  current: LayoutContext["attendance"];
};

const round = "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition active:scale-95 disabled:pointer-events-none disabled:opacity-40";

export const PhoneAttendanceTop = ({ month, onChange, summary, today, current }: Props) => {
  const { t, i18n } = useTranslation();

  const hours = (summary?.dailyDetails ?? [])
    .filter((day) => day.isWorkingDay && day.date <= today)
    .reduce((total, day) => total + day.workedHours, 0);

  const now = new Date();
  const isCurrentMonth = month >= new Date(now.getFullYear(), now.getMonth(), 1);
  const step = (by: number) => onChange(new Date(month.getFullYear(), month.getMonth() + by, 1));

  // today's shift against the hours required
  const day = current.summary?.dailyDetails.find((item) => item.date === current.shiftDate);
  const running = current.mode === "Check-out";
  const workedHours = (running ? current.getDayDetails(current.shiftDate)?.workedHours : day?.workedHours) ?? 0;
  const seconds = Math.floor(workedHours * 3600 + 0.001);
  const clock = [seconds / 3600, (seconds / 60) % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");
  const progress = day?.requiredHours ? Math.min(workedHours / day.requiredHours, 1) : 0;
  const location = locationState(current);
  const started = current.todayRecords.length > 0;

  const pills = [
    { label: t("attendance.summary.daysWorked"), value: summary?.workedDays, box: "bg-[hsl(223_52%_42%)] text-[#fff]" },
    { label: t("attendance.summary.daysLate"), value: summary?.lateArrivals, box: "bg-brand/30 text-foreground" },
    { label: t("attendance.summary.daysAbsent"), value: summary?.absentDays, box: "bg-destructive/15 text-destructive" },
  ];

  return (
    <div className="space-y-3 md:hidden">
      <div className="flex items-end justify-between gap-3 px-1.5 pt-2">
        <div className="min-w-0">
          <p className="text-[40px] font-light leading-none tracking-[-0.02em] text-foreground">
            <bdi>{summary ? hoursText(hours) : "–"}</bdi>
          </p>
          <p className="mt-1.5 truncate text-caption text-muted-foreground">
            {t("attendance.phone.workedIn", { month: month.toLocaleDateString(i18n.language, { month: "long" }) })}
          </p>
        </div>
        <div className="flex shrink-0 items-center rounded-full bg-white p-0.5 text-label font-semibold text-foreground">
          <button type="button" className={round} onClick={() => step(-1)} aria-label={t("attendance.period.previousMonth")}>
            <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" />
          </button>
          <span className="min-w-[3.25rem] text-center">{month.toLocaleDateString(i18n.language, { month: "short" })}</span>
          <button type="button" className={round} onClick={() => step(1)} disabled={isCurrentMonth} aria-label={t("attendance.period.nextMonth")}>
            <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
          </button>
        </div>
      </div>

      {/* label above, slim pill below; the wider the count, the wider the pill */}
      <div className="flex gap-1.5">
        {pills.map(({ label, value, box }) => (
          <div key={label} className="min-w-0" style={{ flex: `${Math.max(value ?? 0, 8)} 1 0%` }}>
            <p className="truncate px-1 pb-1 text-caption text-muted-foreground">{label}</p>
            <div className={cn("flex h-11 items-center rounded-full px-4 text-label font-semibold", box)}>
              <bdi>{value ?? "–"}</bdi>
            </div>
          </div>
        ))}
      </div>

      {started || running ? (
        <div className="rounded-[24px] bg-[#14161C] p-4 text-[#fff]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-caption uppercase tracking-wide opacity-65">{t("attendance.today")}</p>
              <p dir="ltr" className="text-[34px] font-light tabular-nums leading-tight">{clock}</p>
            </div>
            {day?.requiredHours ? (
              <p className="text-end text-caption opacity-75">
                <bdi>{t("attendance.phone.ofRequired", { time: hoursText(day.requiredHours) })}</bdi>
                <br />
                <bdi>{Math.round(progress * 100)}%</bdi>
              </p>
            ) : null}
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#fff]/20">
            <div className="h-full rounded-full bg-[hsl(223_54%_69%)]" style={{ width: `${progress * 100}%` }} />
          </div>
          {started && (
            <div className="mt-3 [&>ul]:justify-start [&>ul]:gap-1.5 [&_li]:gap-1.5 [&_li]:bg-[#fff]/15 [&_li]:px-2.5 [&_li]:text-[#fff]">
              <AttendanceTimes logs={current.todayRecords} />
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-[24px] bg-[#14161C] px-4 py-3.5 text-[#fff]">
          <span className="text-label">{t("attendance.noPunchesToday")}</span>
          {day?.requiredHours ? <span className="text-caption opacity-70"><bdi>{t("attendance.phone.ofRequired", { time: hoursText(day.requiredHours) })}</bdi></span> : null}
        </div>
      )}

      {!location.ok && (
        <p className="flex items-center gap-1.5 px-2 text-caption text-destructive">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          {t(location.key)}
        </p>
      )}
    </div>
  );
};
