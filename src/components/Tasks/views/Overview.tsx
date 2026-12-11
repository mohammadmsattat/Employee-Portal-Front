import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { AlertTriangle, ArrowLeft, CalendarDays, CheckCircle2, ListTodo } from "@/components/icons";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import { formatSpent } from "@/components/Tasks/panel/TimeSection";
import { cn } from "@/lib/utils";
import ListView from "./ListView";
import { isClosed, isOverdue, type TaskViewProps } from "./taskMeta";

type Filter = "open" | "overdue" | "week" | "done";

const matches: Record<Filter, (task: any) => boolean> = {
  open: (task) => !isClosed(task),
  overdue: isOverdue,
  // Today and the six days after it
  week: (task) => {
    if (!task.dueDate || isClosed(task)) return false;
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    const to = new Date(from);
    to.setDate(to.getDate() + 7);
    const due = new Date(task.dueDate);
    return due >= from && due < to;
  },
  done: (task) => {
    if (task.status !== "done" || !task.completedAt) return false;
    const done = new Date(task.completedAt);
    const now = new Date();
    return done.getMonth() === now.getMonth() && done.getFullYear() === now.getFullYear();
  },
};

const STATUS_COLORS: Record<string, string> = {
  todo: "#94a3b8",
  in_progress: "#3b82f6",
  review: "#f59e0b",
  pending: "#eab308",
  on_hold: "#a855f7",
  done: "#10b981",
  cancelled: "#ef4444",
};

const CARDS: { key: Filter; icon: any; tone: string }[] = [
  { key: "open", icon: ListTodo, tone: "bg-blue-50 text-blue-600" },
  { key: "overdue", icon: AlertTriangle, tone: "bg-red-50 text-red-600" },
  { key: "week", icon: CalendarDays, tone: "bg-amber-50 text-amber-600" },
  { key: "done", icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-600" },
];

/** Numbers for one workspace or folder. Every number opens the tasks behind it. */
const Overview = ({
  name,
  subtitle,
  time = [],
  onBack,
  ...views
}: TaskViewProps & { name: string; subtitle: string; time: { user: any; seconds: number }[]; onBack: () => void }) => {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<Filter | "">("");
  const [personId, setPersonId] = useState("");

  const people = useMemo(() => {
    const rows = new Map<string, { user: any; open: number; overdue: number; week: number; done: number; seconds: number }>();
    const row = (user: any) => {
      if (!rows.has(user._id)) rows.set(user._id, { user, open: 0, overdue: 0, week: 0, done: 0, seconds: 0 });
      return rows.get(user._id);
    };
    views.tasks.forEach((task) =>
      task.assignedTo?.forEach((user) => {
        const person = row(user);
        if (matches.open(task)) person.open += 1;
        if (matches.overdue(task)) person.overdue += 1;
        if (matches.week(task)) person.week += 1;
        if (matches.done(task)) person.done += 1;
      }),
    );
    time.forEach(({ user, seconds }) => (row(user).seconds += seconds));
    return [...rows.values()].sort((a, b) => b.overdue - a.overdue || b.open - a.open);
  }, [views.tasks, time]);

  const ofPerson = (task: any) => !personId || task.assignedTo?.some((p) => p._id === personId);
  // The picked card narrows the chart, the people and the list below
  const shown = views.tasks.filter((task) => (!filter || matches[filter](task)) && ofPerson(task));
  const listed = filter ? people.filter((row) => row[filter] > 0 || row.user._id === personId).sort((a, b) => b[filter] - a[filter]) : people;
  const active = (key: string) => (key === filter ? "rounded-lg bg-blue-50 py-1 text-primary" : "");
  const byStatus = Object.keys(STATUS_COLORS)
    .map((status) => ({
      status,
      name: t(`tasks.statuses.${status}`),
      value: shown.filter((task) => task.status === status).length,
    }))
    .filter((item) => item.value > 0);
  const columns = "grid grid-cols-[minmax(0,1fr)_repeat(5,minmax(40px,76px))] items-center gap-2";

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t("tasks.overview.back")}
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-slate-900 sm:text-2xl">
            <bdi>{name}</bdi>
          </h1>
          <p className="truncate text-xs text-slate-400">{subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {CARDS.map(({ key, icon: Icon, tone }) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(filter === key ? "" : key)}
            className={cn(
              "rounded-3xl border bg-white p-4 text-start transition hover:shadow-md",
              filter === key ? "border-primary ring-1 ring-primary" : "border-slate-200",
            )}
          >
            <span className={cn("flex h-9 w-9 items-center justify-center rounded-2xl", tone)}>
              <Icon className="h-4 w-4" />
            </span>
            <span className="mt-3 block text-3xl font-bold text-slate-900">
              {views.tasks.filter((task) => matches[key](task) && ofPerson(task)).length}
            </span>
            <span className="text-sm text-slate-500">{t(`tasks.overview.${key}`)}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
        <section className="flex h-[340px] flex-col rounded-3xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-bold text-slate-800">{t("tasks.overview.byStatus")}</h2>
          {byStatus.length ? (
            <>
              <div className="relative min-h-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={byStatus} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="90%" paddingAngle={3} stroke="none">
                      {byStatus.map((item) => (
                        <Cell key={item.status} fill={STATUS_COLORS[item.status]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.12)" }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold text-slate-900">{shown.length}</span>
                  <span className="text-xs text-slate-400">{t("tasks.overview.tasks")}</span>
                </div>
              </div>
              <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-slate-600">
                {byStatus.map((item) => (
                  <li key={item.status} className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[item.status] }} />
                    {item.name} <b className="text-slate-900">{item.value}</b>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="m-auto text-sm text-slate-400">{t("tasks.noTasks")}</p>
          )}
        </section>

        <section className="h-[340px] overflow-auto rounded-3xl border border-slate-200 bg-white px-3 pb-3">
          <div className="min-w-[460px]">
            <div className={cn(columns, "sticky top-0 z-10 bg-white px-2 pb-2 pt-4 text-[11px] font-semibold uppercase text-slate-400")}>
              <span>{t("tasks.overview.person")}</span>
              {["open", "overdue", "week", "done", "time"].map((key) => (
                <span key={key} className={cn("text-center", active(key))}>
                  {t(`tasks.overview.short.${key}`)}
                </span>
              ))}
            </div>
            {listed.map((row) => (
              <button
                key={row.user._id}
                type="button"
                aria-pressed={personId === row.user._id}
                onClick={() => setPersonId(personId === row.user._id ? "" : row.user._id)}
                className={cn(columns, "w-full rounded-2xl px-2 py-2 text-start text-sm", personId === row.user._id ? "bg-blue-50" : "hover:bg-slate-50")}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <PersonAvatar name={row.user.fullName} image={row.user.profileImage} className="h-8 w-8 text-[11px]" />
                  <span className="truncate font-medium text-slate-700">
                    <bdi>{row.user.fullName}</bdi>
                  </span>
                </span>
                <span className={cn("text-center font-semibold text-slate-800", active("open"))}>{row.open}</span>
                <span className={cn("text-center font-semibold", row.overdue ? "text-red-600" : "text-slate-300", active("overdue"))}>{row.overdue}</span>
                <span className={cn("text-center font-semibold text-slate-800", active("week"))}>{row.week}</span>
                <span className={cn("text-center font-semibold text-slate-800", active("done"))}>{row.done}</span>
                <span className="text-center text-slate-600">{row.seconds ? formatSpent(row.seconds, t) : "—"}</span>
              </button>
            ))}
            {!listed.length && <p className="p-6 text-center text-sm text-slate-400">{t("tasks.overview.noPeople")}</p>}
          </div>
        </section>
      </div>

      <h2 className="text-sm font-bold text-slate-800">
        {t(`tasks.overview.${filter || "all"}`)} ({shown.length})
      </h2>
      {shown.length ? (
        <ListView {...views} tasks={shown} showPlace />
      ) : (
        <p className="rounded-3xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-400">{t("tasks.noTasks")}</p>
      )}
    </div>
  );
};

export default Overview;
