// The month at a glance: only days that need attention are coloured.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { dayKey, hoursText, shortTime } from "@/components/home/dates";
import { useIsPhone } from "@/components/home/HomeCard";
import { Info } from "@/components/icons";
import { Modal } from "@/components/ui/modal";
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
  late: "bg-brand/30 text-foreground",
  absent: "bg-destructive/15 text-destructive",
  missing: "border-2 border-destructive",
  leave: "bg-brand text-[#fff]",
  holiday: "bg-accent text-foreground ring-1 ring-inset ring-brand/60",
  off: "bg-slate-100 text-muted-foreground",
};

const pill = "rounded-full px-3 py-1 text-caption font-semibold";

export const AttendanceCalendar = ({ month, details, logs, leaves, currentDate, group }: Props) => {
  const { t, i18n } = useTranslation();
  const [picked, setPicked] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [sheet, setSheet] = useState(false);
  const phone = useIsPhone();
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
    { type: "late", text: t("attendance.calendar.late"), color: colors.late },
    { type: "absent", text: t("attendance.status.absent"), color: colors.absent },
    { type: "missing", text: t("attendance.status.missingCheckOut"), color: colors.missing },
    { type: "leave", text: t("attendance.calendar.leave"), color: colors.leave },
    { type: "holiday", text: t("attendance.calendar.holiday"), color: colors.holiday },
    { type: "dayOff", text: t("attendance.calendar.dayOff"), color: "bg-slate-200" },
  ];

  const detail = selected && (
<div className="space-y-2.5" aria-live="polite">
          <div className="flex items-center justify-between gap-3 max-sm:justify-end max-sm:empty:hidden">
            <h3 className="text-body font-semibold text-foreground max-sm:hidden">
              {selected.when.toLocaleDateString(i18n.language, { weekday: "long", day: "numeric", month: "long" })}
            </h3>
            {!!selected.day?.workedHours && !selected.missing && (
              <bdi className="shrink-0 text-body text-foreground">{hoursText(selected.day.workedHours)}</bdi>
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

          <div className="empty:hidden [&>ul]:justify-start [&>ul]:gap-1.5 [&_li]:gap-1.5 [&_li]:bg-slate-100 [&_li]:px-2.5">
            <AttendanceTimes logs={selected.records} />
          </div>
        </div>
  );

  // phone: a leave that runs over several days of one week becomes one wide tile
  const cells: { items: typeof days; span: number }[] = [];
  days.forEach((item) => {
    const last = cells[cells.length - 1];
    const prev = last?.items[last.items.length - 1];
    if (item.leave && prev?.leave === item.leave && item.when.getDay() !== 0) {
      last.items.push(item);
      last.span += 1;
    } else cells.push({ items: [item], span: 1 });
  });

  const open = (item: (typeof days)[number]) => {
    setPicked(item.date);
    setSheet(true);
  };

  const phoneTile = (item: (typeof days)[number]) =>
    cn(
      "relative flex h-14 flex-col items-start justify-between rounded-2xl bg-white p-2 text-start text-[15px] font-semibold text-foreground transition",
      !item.records.length && !item.leave && !item.absent && "!bg-transparent text-muted-foreground",
      item.off && !item.day?.isHoliday && !item.records.length && "bg-[repeating-linear-gradient(135deg,transparent_0_5px,hsl(222_20%_9%/0.1)_5px_6px)]",
      item.off && item.day?.isHoliday && colors.holiday,
      item.leave && colors.leave,
      item.absent && colors.absent,
      item.late && colors.late,
      sheet && selected?.date === item.date && "!bg-foreground !text-background",
      item.selectable && "active:scale-95",
    );

  return (
    <section className="surface p-3 sm:p-6">
      {phone && (
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: 7 }, (_, index) => (
            <span key={index} className="pb-1 text-center text-caption text-muted-foreground">
              {new Date(2023, 0, 1 + index).toLocaleDateString(i18n.language, { weekday: "short" }).slice(0, i18n.language.startsWith("ar") ? 8 : 3)}
            </span>
          ))}
          {Array.from({ length: month.getDay() }, (_, index) => (
            <span key={`blank-${index}`} />
          ))}
          {cells.map(({ items, span }) => {
            const item = items[0];
            const wide = span > 1;
            return (
              <button
                key={item.date}
                type="button"
                disabled={!item.selectable}
                aria-current={item.isToday ? "date" : undefined}
                aria-label={[item.when.toLocaleDateString(i18n.language, { day: "numeric", month: "long" }), ...labels(item).map((label) => label.text)].join(", ")}
                onClick={() => open(item)}
                style={wide ? { gridColumn: `span ${span}` } : undefined}
                className={phoneTile(item)}
              >
                <span className="flex w-full items-center justify-between">
                  <span className="flex items-center gap-1">
                    {wide ? `${item.number}–${items[items.length - 1].number}` : item.number}
                    {item.isToday && <span className="h-1.5 w-1.5 rounded-full bg-[hsl(223_52%_42%)]" />}
                  </span>
                  {(item.late || item.missing) && <span className={cn("h-1.5 w-1.5 rounded-full", item.missing ? "bg-destructive" : "bg-[hsl(223_52%_42%)]")} />}
                </span>
                {wide && <span className="max-w-full truncate text-caption font-medium">{leaveName(item.leave!)}</span>}
              </button>
            );
          })}
        </div>
      )}

      <div className={cn("grid grid-cols-7 gap-1 sm:gap-2", phone && "hidden")}>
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
              "flex h-10 items-center justify-center rounded-2xl text-[16px] font-semibold transition sm:h-14 sm:text-[22px]",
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

      <div className="mt-3 flex items-center gap-2 max-sm:justify-end sm:mt-4">
        <ul className="flex flex-1 flex-wrap justify-center gap-x-3 gap-y-1.5 max-sm:justify-start sm:gap-x-4">
          {legend.map(({ text, color }) => (
            <li key={text} className="flex items-center gap-1.5 whitespace-nowrap text-caption text-muted-foreground">
              <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", color)} />
              {text}
            </li>
          ))}
        </ul>
        <button
          type="button"
          aria-label={t("attendance.calendar.help")}
          onClick={() => setShowHelp(true)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-primary transition hover:bg-primary hover:text-white max-sm:hidden"
        >
          <Info className="h-4 w-4" />
        </button>
      </div>

      <Modal open={showHelp} onClose={() => setShowHelp(false)} title={t("attendance.calendar.help")} dismissible className="sm:max-w-sm" bodyClassName="py-4">
        <dl className="space-y-3">
          {legend.map(({ type, text, color }) => (
            <div key={type} className="flex items-start gap-3">
              <span className={cn("mt-1 h-3 w-3 shrink-0 rounded-full", color)} />
              <div>
                <dt className="text-label font-semibold text-foreground">{text}</dt>
                <dd className="text-caption text-muted-foreground">{t(`attendance.calendar.about.${type}`)}</dd>
              </div>
            </div>
          ))}
        </dl>
      </Modal>

      {selected && !phone && (
        <div className="mt-4 rounded-3xl bg-white p-4">
          {detail}
        </div>
      )}

      <Modal open={phone && sheet && !!selected} onClose={() => setSheet(false)} title={selected ? selected.when.toLocaleDateString(i18n.language, { weekday: "long", day: "numeric", month: "long" }) : ""} dismissible bodyClassName="py-4">
        {detail}
      </Modal>
    </section>
  );
};
