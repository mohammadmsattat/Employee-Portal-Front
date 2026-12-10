// Hours worked on each of the last seven days.
import { useTranslation } from "react-i18next";
import HomeCard from "./HomeCard";
import type { AttendanceSummary } from "@/lib/attendanceCalculator";

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const hoursText = (hours: number) => {
  const minutes = Math.round(hours * 60);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

export default function WeekCard({ summary, className }: { summary: AttendanceSummary | null; className?: string }) {
  const { t, i18n } = useTranslation();

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const worked = summary?.dailyDetails.find((day) => day.date === dayKey(date))?.workedHours ?? 0;
    return { date, worked };
  });

  const total = days.reduce((sum, day) => sum + day.worked, 0);
  const longest = Math.max(8, ...days.map((day) => day.worked));

  return (
    <HomeCard title={t("home.myWeek")} to="/attendance" className={className}>
      <div className="flex items-baseline gap-2">
        <span dir="ltr" className="text-display font-light text-foreground">{hoursText(total)}</span>
        <span className="text-caption text-muted-foreground">{t("home.last7Days")}</span>
      </div>

      <div className="mt-4 flex min-h-[160px] flex-1 items-stretch justify-between gap-2">
        {days.map(({ date, worked }, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-2" title={hoursText(worked)}>
            <div className="flex w-full flex-1 items-end justify-center">
              <span
                className={`w-2.5 rounded-full ${worked ? (i === 6 ? "bg-primary" : "bg-primary/45") : "bg-slate-200"}`}
                style={{ height: `${Math.max((worked / longest) * 100, 6)}%` }}
              />
            </div>
            <span className={`text-caption ${i === 6 ? "font-bold text-primary" : "text-muted-foreground"}`}>
              {date.toLocaleDateString(i18n.language, { weekday: "narrow" })}
            </span>
          </div>
        ))}
      </div>
    </HomeCard>
  );
}
