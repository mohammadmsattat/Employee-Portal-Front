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
    { label: t("attendance.summary.daysLate"), value: summary?.lateArrivals, color: summary?.lateArrivals ? "text-amber-600" : "" },
    {
      label: t("attendance.summary.hoursWorked"),
      value: summary && hoursText(hours),
      // a duration is longer than a count: smaller on phones
      size: "text-[30px] sm:text-display",
      note: worked > 0 && t("attendance.summary.perDay", { time: hoursText(hours / worked) }),
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {numbers.map(({ label, value, note, color, size = "text-display" }) => (
        <div key={label} className="flex flex-col items-center rounded-3xl bg-white/75 px-2 py-4 text-center">
          <dt className="text-caption text-muted-foreground">{label}</dt>
          <dd className={cn("flex min-h-[2.75rem] items-center whitespace-nowrap font-light leading-tight text-foreground", size, color)}>
            <bdi>{value ?? "–"}</bdi>
          </dd>
          {note && <dd className="text-caption text-muted-foreground">{note}</dd>}
        </div>
      ))}
    </dl>
  );
};
