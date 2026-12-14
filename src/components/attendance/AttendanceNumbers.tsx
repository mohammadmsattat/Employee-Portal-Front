// The chosen period in four numbers, in the style of the home header.
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { hoursText } from "@/components/home/dates";
import type { AttendanceSummary } from "@/lib/attendanceCalculator";

export const AttendanceNumbers = ({ summary, today }: { summary: AttendanceSummary | null; today: string }) => {
  const { t } = useTranslation();

  const hours = (summary?.dailyDetails ?? [])
    .filter((day) => day.isWorkingDay && day.date <= today)
    .reduce((total, day) => total + day.workedHours, 0);
  const worked = summary?.workedDays ?? 0;

  const numbers = [
    {
      label: t("attendance.summary.daysWorked"),
      value: summary?.workedDays,
      note: summary && t("attendance.summary.ofWorkingDays", { total: summary.totalWorkingDays }),
    },
    { label: t("attendance.summary.daysAbsent"), value: summary?.absentDays, color: summary?.absentDays ? "text-destructive" : "" },
    { label: t("attendance.summary.daysLate"), value: summary?.lateArrivals, color: summary?.lateArrivals ? "text-[hsl(223_52%_42%)]" : "" },
    {
      label: t("attendance.summary.hoursWorked"),
      value: summary && hoursText(hours),
      note: worked > 0 && t("attendance.summary.perDay", { time: hoursText(hours / worked) }),
    },
  ];

  return (
    <dl className="stagger grid grid-cols-4 gap-0 rounded-3xl bg-white/60 py-2 sm:gap-2 sm:bg-transparent sm:py-0">
      {numbers.map(({ label, value, note, color }) => (
        <div key={label} className="flex flex-col items-center justify-start px-1 text-center max-sm:border-s max-sm:border-slate-300/50 first:max-sm:border-s-0 sm:rounded-3xl sm:bg-white/60 sm:px-2 sm:py-4">
          <dt className="text-caption leading-tight text-muted-foreground max-sm:order-2 max-sm:mt-0.5">{label}</dt>
          <dd className={cn("flex min-h-[1.75rem] items-center whitespace-nowrap text-[20px] font-light leading-tight text-foreground max-sm:order-1 sm:min-h-[2.5rem] sm:text-display", color)}>
            <bdi>{value ?? "–"}</bdi>
          </dd>
          {note && <dd className="text-caption text-muted-foreground max-sm:hidden">{note}</dd>}
        </div>
      ))}
    </dl>
  );
};
