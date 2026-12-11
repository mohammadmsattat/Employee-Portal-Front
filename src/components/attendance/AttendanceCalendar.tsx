// The month at a glance: only days that need attention are coloured.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { dayKey, hoursText, shortTime } from "@/components/home/dates";
import { Info } from "@/components/icons";
import { cn } from "@/lib/utils";
import { isMissingCheckOut } from "@/lib/attendanceHelpers";
import { getDayOffCalendarRule, type DailyAttendance, type GroupSettings } from "@/lib/attendanceCalculator";
import { AttendanceTimes } from "./AttendanceTimes";
import type { AttendanceFingerprint } from "@/interfaces/attendance";

export type LeaveDays = { from: string; to: string; typeKey?: string; reason?: string };

type Props = {
  /** First day of the shown month. */
  month: Date;
  details: Map<string, DailyAttendance>;
  logs: Map<string, AttendanceFingerprint[]>;
  leaves: LeaveDays[];
  /** The shift shown in the today card. */
  currentDate: string;
  group?: GroupSettings | null;
};

const colors = {
  late: "bg-amber-200 text-amber-900",
  absent: "bg-destructive/15 text-destructive",
  missing: "border-2 border-destructive",
  leave: "bg-violet-200 text-violet-900",
  holiday: "bg-teal-200 text-teal-900",
  off: "bg-slate-100 text-muted-foreground",
};

const pill = "rounded-full px-3 py-1 text-caption font-semibold";

export const AttendanceCalendar = ({ month, details, logs, leaves, currentDate, group }: Props) => {
  const { t, i18n } = useTranslation();
  const [picked, setPicked] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const timezone = group?.locationId?.timezone;

  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();

  const days = Array.from({ length }, (_, index) => {
    const when = new Date(month.getFullYear(), month.getMonth(), index + 1);
    const date = dayKey(when);
    const records = logs.get(date) ?? [];
    const day = details.get(date);
    const isToday = date === currentDate;

    const leave = records.length ? undefined : leaves.find((item) => date >= item.from && date <= item.to);
    const absent = !leave && date < currentDate && !!day?.isAbsent;
    const late = records.length > 0 && !!day?.late;
    const missing = !isToday && isMissingCheckOut(records, timezone);
    const off = !records.length && !leave && day?.isWorkingDay === false;
    const holiday = day?.isHoliday && group ? getDayOffCalendarRule(date, group)?.title : undefined;
    // today's details are already in the today card
    const selectable = !isToday && (records.length > 0 || absent || !!leave || off);

    return { number: index + 1, when, date, records, day, isToday, leave, absent, late, missing, off, holiday, selectable };
  });

  // the chosen day, otherwise the last day with something to show
  const selected =
    days.find((item) => item.date === picked && item.selectable) ??
    [...days].reverse().find((item) => item.date < currentDate && (item.records.length > 0 || item.absent));

  const leaveName = (leave: LeaveDays) =>
    leave.typeKey ? t(`home.leaveTypes.${leave.typeKey}`, leave.typeKey) : t("attendance.calendar.leave");

  const labels = (item: (typeof days)[number]) =>
    [
      item.late && { text: t("attendance.status.late", { time: shortTime(item.day!.lateMinutes) }), color: colors.late },
      item.absent && { text: t("attendance.status.absent"), color: colors.absent },
      item.missing && { text: t("attendance.status.missingCheckOut"), color: "bg-destructive/10 text-destructive" },
      !item.missing && item.records.at(-1)?.type === "Check-in" && { text: t("attendance.status.working"), color: "bg-primary/10 text-primary" },
      item.leave && { text: leaveName(item.leave), color: colors.leave },
      item.off && (item.day?.isHoliday
        ? { text: item.holiday || t("attendance.calendar.holiday"), color: colors.holiday }
        : { text: t("attendance.calendar.dayOff"), color: colors.off }),
    ].filter(Boolean) as { text: string; color: string }[];

  const legend = [
    { text: t("attendance.calendar.late"), color: colors.late },
    { text: t("attendance.status.absent"), color: colors.absent },
    { text: t("attendance.status.missingCheckOut"), color: colors.missing },
    { text: t("attendance.calendar.leave"), color: colors.leave },
    { text: t("attendance.calendar.holiday"), color: colors.holiday },
    { text: t("attendance.calendar.dayOff"), color: "bg-slate-200" },
  ];

  return (
    <section className="rounded-[28px] bg-white/75 p-4 sm:p-6">
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {Array.from({ length: 7 }, (_, index) => {
          const weekday = new Date(2023, 0, 1 + index); // a Sunday week
          return (
            <span key={index} className="pb-1 text-center text-caption text-muted-foreground">
              <span className="sm:hidden">{weekday.toLocaleDateString(i18n.language, { weekday: "narrow" })}</span>
              <span className="hidden sm:inline">{weekday.toLocaleDateString(i18n.language, { weekday: "short" })}</span>
            </span>
          );
        })}

        {Array.from({ length: month.getDay() }, (_, index) => (
          <span key={`blank-${index}`} />
        ))}

        {days.map((item) => (
          <button
            key={item.date}
            type="button"
            disabled={!item.selectable}
            aria-pressed={selected?.date === item.date}
            aria-current={item.isToday ? "date" : undefined}
            aria-label={[item.when.toLocaleDateString(i18n.language, { day: "numeric", month: "long" }), ...labels(item).map((label) => label.text)].join(", ")}
            onClick={() => setPicked(item.date)}
            className={cn(
              "flex h-11 items-center justify-center rounded-2xl text-[19px] font-semibold transition sm:h-14 sm:text-[22px]",
              item.records.length ? "bg-white text-foreground" : "text-muted-foreground",
              item.off && (item.day?.isHoliday ? colors.holiday : colors.off),
              item.leave && colors.leave,
              item.absent && colors.absent,
              item.late && colors.late,
              item.missing && colors.missing,
              item.selectable && "hover:ring-2 hover:ring-primary/40",
              item.isToday && "ring-2 ring-primary",
              selected?.date === item.date && "ring-2 ring-foreground hover:ring-foreground",
            )}
          >
            {item.number}
          </button>
        ))}
      </div>

      <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        {legend.map(({ text, color }) => (
          <li key={text} className="flex items-center gap-1.5 text-caption text-muted-foreground">
            <span className={cn("h-3 w-3 rounded-full", color)} />
            {text}
          </li>
        ))}
        <li>
          <button
            type="button"
            aria-expanded={showHelp}
            aria-label={t("attendance.calendar.help")}
            onClick={() => setShowHelp(!showHelp)}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full transition",
              showHelp ? "bg-primary text-white" : "bg-white text-primary hover:bg-primary hover:text-white",
            )}
          >
            <Info className="h-5 w-5" />
          </button>
        </li>
      </ul>

      {showHelp && (
        <dl className="mt-3 space-y-2 rounded-3xl bg-white p-4">
          {(["leave", "holiday", "dayOff"] as const).map((type) => (
            <div key={type} className="flex items-start gap-2">
              <span className={cn("mt-1 h-3 w-3 shrink-0 rounded-full", type === "dayOff" ? "bg-slate-200" : colors[type])} />
              <div>
                <dt className="text-label font-semibold text-foreground">{t(`attendance.calendar.${type}`)}</dt>
                <dd className="text-label text-muted-foreground">{t(`attendance.calendar.about.${type}`)}</dd>
              </div>
            </div>
          ))}
        </dl>
      )}

      {selected && (
        <div className="mt-4 space-y-3 rounded-3xl bg-white p-4" aria-live="polite">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-section font-semibold text-foreground">
              {selected.when.toLocaleDateString(i18n.language, { weekday: "long", day: "numeric", month: "long" })}
            </h3>
            {!!selected.day?.workedHours && !selected.missing && (
              <bdi className="shrink-0 text-section font-light text-foreground">{hoursText(selected.day.workedHours)}</bdi>
            )}
          </div>

          <div className="flex flex-wrap gap-2 empty:hidden">
            {labels(selected).map(({ text, color }) => (
              <span key={text} className={cn(pill, color)}>
                {text}
              </span>
            ))}
          </div>

          {selected.leave?.reason && <p className="text-label text-muted-foreground">{selected.leave.reason}</p>}

          <div className="empty:hidden [&>*]:justify-start">
            <AttendanceTimes logs={selected.records} />
          </div>
        </div>
      )}
    </section>
  );
};
