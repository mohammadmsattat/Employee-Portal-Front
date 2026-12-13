// Page title and the one place the month is chosen.
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "@/components/icons";

type Props = {
  month: Date;
  onChange: (month: Date) => void;
};

const round =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-foreground transition hover:bg-primary hover:text-white disabled:pointer-events-none disabled:opacity-40";

export const AttendanceHeader = ({ month, onChange }: Props) => {
  const { t, i18n } = useTranslation();

  const now = new Date();
  const isCurrentMonth = month >= new Date(now.getFullYear(), now.getMonth(), 1);
  const step = (by: number) => onChange(new Date(month.getFullYear(), month.getMonth() + by, 1));

  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-foreground sm:text-[40px]">{t("attendance.title")}</h1>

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
    </header>
  );
};
