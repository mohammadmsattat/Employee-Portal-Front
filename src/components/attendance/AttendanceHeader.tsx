// Page title and the one place the period is chosen.
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { useAttendanceFilters } from "@/hooks/Attendance/useAttendanceFilters";

type Props = ReturnType<typeof useAttendanceFilters> & { today: string };

const round =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-foreground transition hover:bg-primary hover:text-white disabled:pointer-events-none disabled:opacity-40";
const dateInput =
  "h-11 min-w-0 flex-1 rounded-full border-0 bg-white px-4 text-label text-foreground outline-none focus:ring-2 focus:ring-primary/30 sm:flex-none";

export const AttendanceHeader = ({
  filterType,
  setFilterType,
  selectedMonth,
  setSelectedMonth,
  selectedYear,
  setSelectedYear,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  today,
}: Props) => {
  const { t, i18n } = useTranslation();

  const month = new Date(selectedYear, selectedMonth);
  const isCurrentMonth = today.slice(0, 7) <= `${selectedYear}-${String(selectedMonth + 1).padStart(2, "0")}`;

  const step = (by: number) => {
    const next = new Date(selectedYear, selectedMonth + by);
    setSelectedMonth(next.getMonth());
    setSelectedYear(next.getFullYear());
  };

  return (
    <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <h1 className="text-display font-light tracking-tight text-foreground">{t("attendance.title")}</h1>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="grid grid-cols-3 rounded-full bg-white/75 p-1">
          {(["month", "all", "custom"] as const).map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={filterType === type}
              onClick={() => setFilterType(type)}
              className={cn(
                "h-9 rounded-full px-5 text-label font-semibold transition",
                filterType === type ? "bg-primary text-white" : "text-muted-foreground hover:text-primary",
              )}
            >
              {t(`attendance.period.${type}`)}
            </button>
          ))}
        </div>

        {filterType === "month" && (
          <div className="flex items-center justify-between gap-2">
            <button type="button" className={round} onClick={() => step(-1)} aria-label={t("attendance.period.previousMonth")}>
              <ChevronLeft className="h-5 w-5 rtl:-scale-x-100" />
            </button>
            <span className="min-w-[9rem] text-center text-label font-semibold text-foreground">
              {month.toLocaleDateString(i18n.language, { month: "long", year: "numeric" })}
            </span>
            <button type="button" className={round} onClick={() => step(1)} disabled={isCurrentMonth} aria-label={t("attendance.period.nextMonth")}>
              <ChevronRight className="h-5 w-5 rtl:-scale-x-100" />
            </button>
          </div>
        )}

        {filterType === "custom" && (
          <div className="flex items-center gap-2">
            <input type="date" aria-label={t("attendance.period.from")} className={dateInput} value={startDate} max={endDate || today} onChange={(e) => setStartDate(e.target.value)} />
            <input type="date" aria-label={t("attendance.period.to")} className={dateInput} value={endDate} min={startDate} max={today} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        )}
      </div>
    </header>
  );
};
