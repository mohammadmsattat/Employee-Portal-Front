import { useState } from "react";
import { useTranslation } from "react-i18next";
import { addDays, addMonths, differenceInCalendarDays, endOfMonth, startOfMonth, startOfWeek } from "date-fns";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { cn } from "@/lib/utils";
import { useIsPhone } from "@/components/home/HomeCard";
import { People } from "./parts";
import { STATUS_DOT, isOverdue, type TaskViewProps } from "./taskMeta";

/** Each task is a bar from its start date to its due date, by days. */
const TimelineView = (props: TaskViewProps) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith("ar") ? "ar-u-nu-latn" : "en-GB";
  const phone = useIsPhone();
  const [zoom, setZoom] = useState<"weeks" | "month">("weeks");
  const [anchor, setAnchor] = useState(() => new Date());

  const first = zoom === "month" ? startOfMonth(anchor) : startOfWeek(anchor, { weekStartsOn: 1 });
  const total = zoom === "month" ? endOfMonth(anchor).getDate() : phone ? 7 : 14;
  const days = Array.from({ length: total }, (_, index) => addDays(first, index));
  const todayIndex = differenceInCalendarDays(new Date(), first);
  const move = (step: number) =>
    setAnchor(zoom === "month" ? addMonths(anchor, step) : addDays(anchor, step * 7));

  const dated = props.tasks.filter((task) => task.startDate || task.dueDate);
  const undated = props.tasks.filter((task) => !task.startDate && !task.dueDate);

  const span = (task: any) => {
    const a = new Date(task.startDate || task.dueDate);
    const b = new Date(task.dueDate || task.startDate);
    const from = differenceInCalendarDays(a < b ? a : b, first);
    const to = differenceInCalendarDays(a < b ? b : a, first);
    if (to < 0 || from >= total) return null;
    return { from: Math.max(from, 0), to: Math.min(to, total - 1) };
  };

  const rows = dated
    .map((task) => ({ task, range: span(task) }))
    .filter((row) => row.range)
    .sort((a, b) => a.range!.from - b.range!.from);

  const columns = { gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` };
  const button = "rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white/70 max-md:bg-secondary max-md:py-2";

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white max-md:rounded-[22px] max-md:border-0">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
        <button type="button" className={button} onClick={() => move(-1)} aria-label={t("tasks.previous")}>
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
        </button>
        <button type="button" className={button} onClick={() => setAnchor(new Date())}>
          {t("tasks.today")}
        </button>
        <button type="button" className={button} onClick={() => move(1)} aria-label={t("tasks.next")}>
          <ChevronRight className="h-4 w-4 rtl:rotate-180" />
        </button>
        <span className="text-sm font-semibold text-slate-800 max-md:order-last max-md:w-full">
          {first.toLocaleDateString(locale, { day: "numeric", month: "short" })} –{" "}
          {days[total - 1].toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })}
        </span>
        <div className="ms-auto flex gap-1">
          {(["weeks", "month"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setZoom(key)}
              className={cn(button, zoom === key && "border-primary bg-primary text-white hover:bg-primary max-md:bg-[#14161C] max-md:text-[#fff]")}
            >
              {t(`tasks.zoom.${key === "weeks" && phone ? "week" : key}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <div style={{ minWidth: (phone ? 110 : 150) + total * (phone ? 44 : 40) }}>
          <div className="flex border-b border-slate-100">
            <div className="sticky start-0 z-10 w-[150px] shrink-0 bg-white max-md:w-[110px] sm:w-[240px]" />
            <div className="grid flex-1" style={columns}>
              {days.map((day, index) => (
                <div
                  key={index}
                  className={cn("py-2 text-center text-caption text-slate-400", index === todayIndex && "font-bold text-primary")}
                >
                  <div>{day.toLocaleDateString(locale, { weekday: "narrow" })}</div>
                  <div className="text-xs">{day.getDate()}</div>
                </div>
              ))}
            </div>
          </div>

          {rows.map(({ task, range }) => (
            <div key={task._id} className="flex border-b border-slate-50">
              <button
                type="button"
                onClick={() => props.onOpen(task)}
                className="sticky start-0 z-10 w-[150px] shrink-0 bg-white px-3 py-2 text-start hover:bg-slate-50 max-md:w-[110px] sm:w-[240px]"
              >
                <span className="block truncate text-sm font-semibold text-slate-800">{task.title}</span>
                {props.showPlace && task.context && (
                  <span className="block truncate text-xs text-slate-400">{task.context.listName}</span>
                )}
              </button>
              <div className="relative grid flex-1 items-center" style={columns}>
                {todayIndex >= 0 && todayIndex < total && (
                  <span className="row-start-1 h-full w-full bg-blue-50/70" style={{ gridColumn: todayIndex + 1 }} />
                )}
                <button
                  type="button"
                  title={task.title}
                  onClick={() => props.onOpen(task)}
                  style={{ gridColumn: `${range!.from + 1} / ${range!.to + 2}` }}
                  className={cn(
                    "row-start-1 mx-0.5 flex h-8 items-center gap-1.5 overflow-hidden rounded-xl border bg-slate-50 px-2",
                    isOverdue(task) ? "border-red-300 bg-red-50" : "border-slate-200",
                  )}
                >
                  <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", STATUS_DOT[task.status])} />
                  {range!.to > range!.from && <People people={task.assignedTo} max={2} />}
                  {range!.to - range!.from > 2 && <span className="truncate text-xs text-slate-700">{task.title}</span>}
                </button>
              </div>
            </div>
          ))}

          {!rows.length && <p className="p-6 text-center text-sm text-slate-400">{t("tasks.noTasksInRange")}</p>}
        </div>
      </div>

      {undated.length > 0 && (
        <div className="border-t border-slate-100 p-3">
          <p className="mb-2 text-xs font-semibold text-slate-400">
            {t("tasks.noDate")} ({undated.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {undated.map((task) => (
              <button key={task._id} type="button" onClick={() => props.onOpen(task)} className={button}>
                {task.title}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default TimelineView;
