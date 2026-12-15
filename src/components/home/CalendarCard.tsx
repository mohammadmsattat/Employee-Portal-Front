// A week of my tasks: bars across the days on wide screens, a day list on phones.
import { useFitCount } from "@/hooks/useFitCount";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "@/components/icons";
import { useIsPhone } from "./HomeCard";
import { toggleCard, useCardOpen } from "@/hooks/useCardOpen";
import { addDays, dayKey, weekStart } from "./dates";
import type { MyTask } from "@/rtk/Tasks/globalDashboardApi";
import { cn } from "@/lib/utils";

const MAX_ROWS = 6;

// a task runs from its start date to its due date; with only one of them it takes one day
const span = (task: MyTask) => {
  const from = task.startDate || task.dueDate;
  const to = task.dueDate || task.startDate;
  if (!from || !to) return null;
  const [a, b] = [dayKey(new Date(from)), dayKey(new Date(to))];
  return a <= b ? { from: a, to: b } : { from: b, to: a };
};

export default function CalendarCard({ tasks, failed, className }: { tasks: MyTask[]; failed?: boolean; className?: string }) {
  const { t, i18n } = useTranslation();
  const [selected, setSelected] = useState(() => new Date());
  const open = useCardOpen("calendar");
  const phone = useIsPhone();

  const today = dayKey(new Date());
  const start = weekStart(selected);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const keys = days.map(dayKey);

  const month = (offset: number) => new Date(selected.getFullYear(), selected.getMonth() + offset, 1);
  const monthName = (date: Date) => date.toLocaleDateString(i18n.language, { month: "long" });

  const dated = tasks.flatMap((task) => {
    const range = span(task);
    return range ? [{ task, ...range }] : [];
  });
  const thisWeek = dated.filter((item) => item.from <= keys[6] && item.to >= keys[0]);
  const selectedKey = dayKey(selected);
  // as many bars as fit, the rest is "+N more"
  const { ref: barsRef, shown } = useFitCount(thisWeek.length, 41, 28);
  const barRows = Math.min(shown, MAX_ROWS);
  const onSelected = dated.filter((item) => item.from <= selectedKey && item.to >= selectedKey);

  // closed: how busy the week is, what is due today, what comes next
  const dueToday = dated.filter((item) => item.from <= today && item.to >= today).length;
  const next = dated.filter((item) => item.from > today).sort((a, b) => (a.from < b.from ? -1 : 1))[0];
  const toggle = (
    <button
      type="button"
      onClick={() => toggleCard("calendar")}
      aria-expanded={open}
      aria-label={t(open ? "home.showLess" : "home.showMore")}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-foreground transition hover:bg-primary hover:text-white"
    >
      {open ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
    </button>
  );

  if (!open && !failed && phone) {
    return (
      <section className={cn("min-w-0 surface px-3 max-md:!bg-white", className)}>
        <button type="button" onClick={() => toggleCard("calendar")} aria-expanded={false} className="flex h-12 w-full items-center gap-3 text-start">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
            <Calendar className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1 truncate text-caption font-medium uppercase tracking-wide text-foreground">
            {selected.toLocaleDateString(i18n.language, { month: "long", year: "numeric" })}
          </span>
          <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-label font-semibold text-foreground">
            {dueToday ? t("home.dueTodayCount", { count: dueToday }) : t("home.nothingDueToday")}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
      </section>
    );
  }

  if (!open && !failed) {
    return (
      <section className={cn("flex min-w-0 flex-col surface p-4 sm:p-5", className)}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-section font-semibold text-foreground">
            {selected.toLocaleDateString(i18n.language, { month: "long", year: "numeric" })}
          </h2>
          {toggle}
        </div>
        <div className="mt-3 grid grid-cols-7 text-center">
          {days.map((date, i) => {
            const busy = thisWeek.some((item) => item.from <= keys[i] && item.to >= keys[i]);
            const isToday = keys[i] === today;
            return (
              <div key={keys[i]} className="flex flex-col items-center gap-1.5">
                <span className={`text-caption ${isToday ? "font-bold text-foreground" : "text-muted-foreground"}`}>
                  {date.toLocaleDateString(i18n.language, { weekday: "narrow" })}
                </span>
                <span className={`h-2.5 w-2.5 rounded-full ${isToday ? "bg-primary ring-4 ring-primary/15" : busy ? "bg-primary/60" : "bg-slate-300"}`} />
              </div>
            );
          })}
        </div>
        <div className="mt-auto pt-3">
          <p className="text-body font-semibold text-foreground">{dueToday ? t("home.dueTodayCount", { count: dueToday }) : t("home.nothingDueToday")}</p>
          {next && (
            <p className="truncate text-caption text-muted-foreground">
              {t("home.nextTask", {
                title: next.task.title,
                day: new Date(next.from + "T00:00:00").toLocaleDateString(i18n.language, { weekday: "short", day: "numeric", month: "short" }),
              })}
            </p>
          )}
        </div>
      </section>
    );
  }

  const pill = "rounded-full bg-white px-4 py-2 text-caption font-semibold text-foreground transition hover:text-primary";
  const arrow = "flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-white";

  return (
    <section className={cn("flex min-w-0 flex-col surface p-4 sm:p-5", className)}>
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => setSelected(month(-1))} className={pill}>{monthName(month(-1))}</button>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setSelected(addDays(selected, -7))} aria-label={t("home.previousWeek")} className={arrow}>
            <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" />
          </button>
          <h2 className="text-center text-section font-semibold text-foreground">
            {selected.toLocaleDateString(i18n.language, { month: "long", year: "numeric" })}
          </h2>
          <button type="button" onClick={() => setSelected(addDays(selected, 7))} aria-label={t("home.nextWeek")} className={arrow}>
            <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
          </button>
        </div>
        <button type="button" onClick={() => setSelected(month(1))} className={pill}>{monthName(month(1))}</button>
        {toggle}
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1">
        {days.map((date, i) => {
          const isToday = keys[i] === today;
          const isSelected = keys[i] === selectedKey;
          const busy = thisWeek.some((item) => item.from <= keys[i] && item.to >= keys[i]);

          return (
            <button
              key={keys[i]}
              type="button"
              onClick={() => setSelected(date)}
              className={`flex flex-col items-center gap-1 rounded-2xl py-2 transition ${
                isSelected ? "bg-primary text-white md:bg-white md:!text-primary" : isToday ? "text-primary" : "text-muted-foreground hover:bg-white"
              }`}
            >
              <span className="text-caption">{date.toLocaleDateString(i18n.language, { weekday: "short" })}</span>
              <span className="text-body font-semibold">{date.getDate()}</span>
              <span className={`h-1.5 w-1.5 rounded-full md:hidden ${busy ? "bg-current" : "bg-transparent"}`} />
            </button>
          );
        })}
      </div>

      {failed ? (
        <p className="flex flex-1 items-center justify-center py-8 text-label text-muted-foreground">{t("home.tasksFailed")}</p>
      ) : (
        <>
          {/* wide screens: bars over the days */}
          <div ref={barsRef} className="relative mt-2 hidden min-h-[64px] flex-1 overflow-hidden md:block">
            <div aria-hidden className="absolute inset-0 grid grid-cols-7">
              {keys.map((key) => (
                <span key={key} className="mx-auto h-full border-s border-dashed border-slate-300/70" />
              ))}
            </div>
            <div className="relative grid grid-cols-7 content-start gap-y-2 py-2">
              {thisWeek.slice(0, barRows).map(({ task, from, to }, row) => {
                const first = from < keys[0] ? 0 : keys.indexOf(from);
                const last = to > keys[6] ? 6 : keys.indexOf(to);

                return (
                  <Link
                    key={task._id}
                    to="/tasks"
                    title={task.title}
                    style={{ gridColumn: `${first + 1} / ${last + 2}`, gridRow: row + 1 }}
                    className={`mx-0.5 min-w-0 rounded-full px-3 py-2 shadow-sm transition hover:opacity-90 ${
                      row % 2 === 0 ? "bg-primary text-white" : "bg-white text-foreground"
                    }`}
                  >
                    <span className="block truncate text-caption font-semibold">{task.title}</span>
                  </Link>
                );
              })}
            </div>
            {!thisWeek.length && <p className="relative py-10 text-center text-label text-muted-foreground">{t("home.noTasksWeek")}</p>}
            {thisWeek.length > barRows && (
              <Link to="/tasks" className="relative block text-center text-caption font-semibold text-primary">
                {t("home.more", { count: thisWeek.length - barRows })}
              </Link>
            )}
          </div>

          {/* phones: the selected day */}
          <ul className="mt-3 space-y-2 md:hidden">
            {onSelected.map(({ task }) => (
              <li key={task._id}>
                <Link to="/tasks" className="block rounded-2xl bg-white px-4 py-3">
                  <span className="block truncate text-label font-semibold text-foreground">{task.title}</span>
                  <span className="block truncate text-caption text-muted-foreground">{task.workspace?.name}</span>
                </Link>
              </li>
            ))}
            {!onSelected.length && <li className="py-4 text-center text-label text-muted-foreground">{t("home.noTasksDay")}</li>}
          </ul>
        </>
      )}
    </section>
  );
}
