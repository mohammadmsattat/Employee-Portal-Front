// Hours worked on each day of this week.
import { useTranslation } from "react-i18next";
import { BarChart3 } from "@/components/icons";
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
    const detail = summary?.dailyDetails.find((day) => day.date === key);
    return { date, key, worked: detail?.workedHours ?? 0, required: detail?.requiredHours ?? 0, late: !!detail?.late };
  });

  const total = days.reduce((sum, day) => sum + day.worked, 0);
  const longest = Math.max(8, ...days.map((day) => day.worked));

  const target = days.reduce((sum, day) => sum + day.required, 0);
  const best = days.reduce((top, day) => (day.worked > top.worked ? day : top), days[0]);
  const workedDays = days.filter((day) => day.worked > 0);
  const average = workedDays.length ? total / workedDays.length : 0;
  const lateDays = days.filter((day) => day.late).length;
  const hours = (n: number) => t("attendance.units.hoursShort", { n: Math.round(n * 10) / 10 });

  return (
    <HomeCard
      title={t("home.myWeek")}
      to="/attendance"
      id="week"
      icon={BarChart3}
      tone="blue"
      summary={<bdi>{target > 0 ? `${hours(total)} / ${hours(target)}` : hours(total)}</bdi>}
      more={
        <div>
          <div className="grid h-36 grid-cols-7">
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

          <dl className="mt-4 grid grid-cols-3 gap-3">
            <div>
              <dt className="text-caption text-muted-foreground">{t("home.bestDay")}</dt>
              <dd className="text-label font-semibold text-foreground">
                {best.worked ? `${best.date.toLocaleDateString(i18n.language, { weekday: "short" })} · ${hoursText(best.worked)}` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-caption text-muted-foreground">{t("home.dailyAverage")}</dt>
              <dd className="text-label font-semibold text-foreground">{workedDays.length ? hoursText(average) : "—"}</dd>
            </div>
            <div>
              <dt className="text-caption text-muted-foreground">{t("home.lateDays")}</dt>
              <dd className="text-label font-semibold text-foreground">{lateDays}</dd>
            </div>
          </dl>
        </div>
      }
      className={className}
    >
      <span className="text-[36px] font-light leading-none text-foreground">
        <bdi>{hours(total)}</bdi>
      </span>
      {target > 0 && <span className="mt-1 block text-caption text-muted-foreground">{t("home.weekOf", { target: hours(target) })}</span>}
      {(
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-primary/10">
          <div className="h-full rounded-full bg-primary" style={{ width: `${target > 0 ? Math.min((total / target) * 100, 100) : 0}%` }} />
        </div>
      )}
    </HomeCard>
  );
}
