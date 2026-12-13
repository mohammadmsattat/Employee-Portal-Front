// Hours worked on each day of this week.
import { useTranslation } from "react-i18next";
import HomeCard from "./HomeCard";
import { addDays, dayKey, hoursText, weekStart } from "./dates";
import type { AttendanceSummary } from "@/lib/attendanceCalculator";

export default function WeekCard({ summary, className }: { summary: AttendanceSummary | null; className?: string }) {
  const { t, i18n } = useTranslation();
  const today = dayKey(new Date());
  const start = weekStart(new Date());

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    const key = dayKey(date);
    return { date, key, worked: summary?.dailyDetails.find((day) => day.date === key)?.workedHours ?? 0 };
  });

  const total = days.reduce((sum, day) => sum + day.worked, 0);
  const longest = Math.max(8, ...days.map((day) => day.worked));

  return (
    <HomeCard title={t("home.myWeek")} to="/attendance" className={className}>
      <div className="flex items-end gap-3">
        <span className="text-[44px] font-light leading-none text-foreground">
          <bdi>{t("attendance.units.hoursShort", { n: Math.round(total * 10) / 10 })}</bdi>
        </span>
        <span className="max-w-[8rem] text-caption leading-tight text-muted-foreground">{t("home.workTimeWeek")}</span>
      </div>

      <div className="mt-4 grid min-h-[190px] flex-1 grid-cols-7">
        {days.map(({ date, key, worked }) => {
          const isToday = key === today;
          const height = `${Math.max((worked / longest) * 100, 8)}%`;

          return (
            <div key={key} className="flex flex-col items-center gap-2" title={hoursText(worked)}>
              <div className="relative w-full flex-1">
                <div className="absolute inset-x-0 bottom-0 top-8 flex items-end justify-center">
                  <span
                    className={`relative w-2.5 rounded-full ${worked ? (isToday ? "bg-primary" : "bg-blue-900") : "bg-slate-300/60"}`}
                    style={{ height }}
                  >
                    {isToday && (
                      <span className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-3 py-1 text-caption font-semibold text-white shadow-pill">
                        {hoursText(worked)}
                      </span>
                    )}
                  </span>
                </div>
              </div>
              <span className={`h-2 w-2 rounded-full ${isToday ? "bg-primary" : worked ? "bg-blue-900" : "bg-slate-300"}`} />
              <span className={`text-caption ${isToday ? "font-bold text-primary" : "text-muted-foreground"}`}>
                {date.toLocaleDateString(i18n.language, { weekday: "narrow" })}
              </span>
            </div>
          );
        })}
      </div>
    </HomeCard>
  );
}
