// One list for every screen size: a day per row, problems marked.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import HomeCard, { Empty } from "@/components/home/HomeCard";
import { hoursText, shortTime } from "@/components/home/dates";
import { ChevronDown } from "@/components/icons";
import { cn } from "@/lib/utils";
import { isMissingCheckOut } from "@/lib/attendanceHelpers";
import { AttendanceTimes, timeText } from "./AttendanceTimes";
import type { AttendanceFingerprint } from "@/interfaces/attendance";
import type { DailyAttendance } from "@/lib/attendanceCalculator";

export type HistoryDay = {
  date: string;
  logs: AttendanceFingerprint[];
  details?: DailyAttendance;
};

type Props = {
  days: HistoryDay[];
  timezone?: string;
  /** Needed only when the list can cross months. */
  showMonth: boolean;
};

const pill = "rounded-full px-2.5 py-0.5 text-caption font-semibold";

export const AttendanceHistory = ({ days, timezone, showMonth }: Props) => {
  const { t, i18n } = useTranslation();
  const [openDay, setOpenDay] = useState<string | null>(null);

  return (
    <HomeCard title={t("attendance.history.title")}>
      {!days.length && <Empty text={t("attendance.history.empty")} />}

      <ul className="space-y-2">
        {days.map(({ date, logs, details }) => {
          const [year, month, day] = date.split("-").map(Number);
          const when = new Date(year, month - 1, day);
          const firstIn = logs.find((log) => log.type === "Check-in");
          const lastOut = [...logs].reverse().find((log) => log.type === "Check-out");
          const missing = isMissingCheckOut(logs, timezone);
          const working = !missing && logs[logs.length - 1]?.type === "Check-in";
          // the row already shows one check-in and one check-out
          const hasMore = logs.length > 2;
          const isOpen = openDay === date;

          return (
            <li key={date} className="rounded-3xl bg-white">
              <button
                type="button"
                disabled={!hasMore}
                aria-expanded={hasMore ? isOpen : undefined}
                onClick={() => setOpenDay(isOpen ? null : date)}
                className="flex w-full items-center gap-3 p-3 text-start"
              >
                <span className="flex w-14 shrink-0 flex-col items-center">
                  <span className="text-section font-semibold leading-tight text-foreground">{day}</span>
                  <span className="text-caption text-muted-foreground">
                    {when.toLocaleDateString(i18n.language, { weekday: "short" })}
                  </span>
                  {showMonth && (
                    <span className="text-caption text-muted-foreground">
                      {when.toLocaleDateString(i18n.language, { month: "short" })}
                    </span>
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  {logs.length ? (
                    <bdi dir="ltr" className="block text-label font-semibold text-foreground">
                      {timeText(firstIn)} → {timeText(lastOut)}
                    </bdi>
                  ) : (
                    <span className={cn(pill, "bg-destructive/10 text-destructive")}>{t("attendance.status.absent")}</span>
                  )}
                  <span className="flex flex-wrap items-center gap-1.5 empty:hidden [&>*]:mt-1">
                    {details?.late && (
                      <span className={cn(pill, "bg-amber-100 text-amber-700")}>
                        {t("attendance.status.late", { time: shortTime(details.lateMinutes) })}
                      </span>
                    )}
                    {missing && <span className={cn(pill, "bg-destructive/10 text-destructive")}>{t("attendance.status.missingCheckOut")}</span>}
                    {working && <span className={cn(pill, "bg-primary/10 text-primary")}>{t("attendance.status.working")}</span>}
                  </span>
                </span>

                {logs.length > 0 && (
                  <bdi className="shrink-0 text-label text-foreground">
                    {details?.workedHours ? hoursText(details.workedHours) : "—"}
                  </bdi>
                )}
                <ChevronDown
                  className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180", !hasMore && "invisible")}
                />
              </button>

              {isOpen && (
                <div className="px-3 pb-3">
                  <AttendanceTimes logs={logs} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </HomeCard>
  );
};
