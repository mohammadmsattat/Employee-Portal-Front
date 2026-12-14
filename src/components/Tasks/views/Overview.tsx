import { useState } from "react";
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

type Pick = { type: "card" | "person" | "status"; value: string } | null;

const countPeople = (tasks: any[], time: { user: any; seconds: number }[]) => {
  const rows = new Map<string, { user: any; open: number; overdue: number; week: number; done: number; total: number; seconds: number }>();
  const row = (user: any) => {
    if (!rows.has(user._id)) rows.set(user._id, { user, open: 0, overdue: 0, week: 0, done: 0, total: 0, seconds: 0 });
    return rows.get(user._id);
  };
  tasks.forEach((task) =>
    task.assignedTo?.forEach((user) => {
      const person = row(user);
      person.total += 1;
      if (matches.open(task)) person.open += 1;
      if (matches.overdue(task)) person.overdue += 1;
      if (matches.week(task)) person.week += 1;
      if (matches.done(task)) person.done += 1;
    }),
  );
  time.forEach(({ user, seconds }) => (row(user).seconds += seconds));
  return [...rows.values()];
};

/**
 * Numbers for one workspace or folder. A card, a person or a chart status can be picked, one at a time.
 * The pick filters everything else; the part it was picked from keeps showing all, so another can be chosen.
 */
const Overview = ({
  name,
  subtitle,
  time = [],
  onBack,
  ...views
}: TaskViewProps & { name: string; subtitle: string; time: { user: any; seconds: number }[]; onBack: () => void }) => {
  const { t } = useTranslation();
  const [pick, setPick] = useState<Pick>(null);
  const isPicked = (type: string, value: string) => pick?.type === type && pick.value === value;
  const toggle = (type: NonNullable<Pick>["type"], value: string) => setPick(isPicked(type, value) ? null : { type, value });

  const shown = views.tasks.filter((task) => {
    if (!pick) return true;
    if (pick.type === "card") return matches[pick.value as Filter](task);
    if (pick.type === "status") return task.status === pick.value;
    return task.assignedTo?.some((p) => p._id === pick.value);
  });
  const sourceOf = (type: string) => (pick?.type === type ? views.tasks : shown);

  const card = pick?.type === "card" ? (pick.value as Filter) : null;
  const status = pick?.type === "status" ? pick.value : null;

  const everyone = countPeople(views.tasks, time);
  const filtered = !pick || pick.type === "person" ? everyone : countPeople(shown, []).map((row) => ({ ...row, seconds: everyone.find((p) => p.user._id === row.user._id)?.seconds || 0 }));
  const listed = filtered.sort((a, b) =>
    card ? b[card] - a[card] : status ? b.total - a.total : b.overdue - a.overdue || b.open - a.open,
  );

  const byStatus = Object.keys(STATUS_COLORS)
    .map((key) => ({
      status: key,
      name: t(`tasks.statuses.${key}`),
      value: sourceOf("status").filter((task) => task.status === key).length,
    }))
    .filter((item) => item.value > 0);

  // A status has its own single column, as the four others would not add up to it
  const keys = status ? ["total"] : ["open", "overdue", "week", "done"];
  const columns = cn(
    "grid items-center gap-2",
    status ? "grid-cols-[minmax(0,1fr)_repeat(2,minmax(64px,110px))]" : "grid-cols-[minmax(0,1fr)_repeat(5,minmax(40px,76px))]",
  );
  const active = (key: string) => (key === card || key === "total" ? "rounded-lg bg-blue-50 py-1 text-primary" : "");
  const label = (key: string) => (key === "total" ? t(`tasks.statuses.${status}`) : t(`tasks.overview.short.${key}`));

  const title = card
    ? t(`tasks.overview.${card}`)
    : status
      ? t(`tasks.statuses.${status}`)
      : pick
        ? everyone.find((row) => row.user._id === pick.value)?.user.fullName
        : t("tasks.overview.all");

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-white/70 max-md:h-11 max-md:w-11 max-md:justify-center max-md:px-0"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          <span className="max-md:hidden">{t("tasks.overview.back")}</span>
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
            aria-pressed={isPicked("card", key)}
            onClick={() => toggle("card", key)}
            className={cn(
              "rounded-3xl border bg-white p-4 text-start transition hover:shadow-md max-md:rounded-[22px] max-md:border-transparent",
              isPicked("card", key) ? "border-primary ring-1 ring-primary" : "border-slate-200",
            )}
          >
            <span className={cn("flex h-9 w-9 items-center justify-center rounded-2xl", tone)}>
              <Icon className="h-4 w-4" />
            </span>
            <span className="mt-3 block text-3xl font-bold text-slate-900">
              {sourceOf("card").filter(matches[key]).length}
            </span>
            <span className="text-sm text-slate-500">{t(`tasks.overview.${key}`)}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
        <section className="flex h-[340px] flex-col rounded-3xl border border-slate-200 bg-white p-4 max-md:rounded-[22px] max-md:border-0">
          <h2 className="text-sm font-bold text-slate-800">{t("tasks.overview.byStatus")}</h2>
          {byStatus.length ? (
            <>
              <div className="relative min-h-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={byStatus}
                      dataKey="value"
                      nameKey="name"
                      innerRadius="62%"
                      outerRadius="90%"
                      paddingAngle={3}
                      stroke="none"
                      className="cursor-pointer outline-none"
                      onClick={(_, index) => toggle("status", byStatus[index].status)}
                    >
                      {byStatus.map((item) => (
                        <Cell key={item.status} fill={STATUS_COLORS[item.status]} fillOpacity={status && status !== item.status ? 0.3 : 1} />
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
              <ul className="flex flex-wrap justify-center gap-1 text-xs text-slate-600">
                {byStatus.map((item) => (
                  <li key={item.status}>
                    <button
                      type="button"
                      aria-pressed={status === item.status}
                      onClick={() => toggle("status", item.status)}
                      className={cn("flex items-center gap-1.5 rounded-full px-2 py-1", status === item.status ? "bg-blue-50 text-primary" : "hover:bg-slate-50")}
                    >
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[item.status] }} />
                      {item.name} <b className="text-slate-900">{item.value}</b>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="m-auto text-sm text-slate-400">{t("tasks.noTasks")}</p>
          )}
        </section>

        <section className="h-[340px] overflow-auto rounded-3xl border border-slate-200 bg-white px-3 pb-3 max-md:rounded-[22px] max-md:border-0">
          <div className={status ? "" : "min-w-[460px]"}>
            <div className={cn(columns, "sticky top-0 z-10 bg-white px-2 pb-2 pt-4 text-caption font-semibold uppercase text-slate-400")}>
              <span>{t("tasks.overview.person")}</span>
              {[...keys, "time"].map((key) => (
                <span key={key} className={cn("text-center", active(key))}>
                  {label(key)}
                </span>
              ))}
            </div>
            {listed.map((row) => (
              <button
                key={row.user._id}
                type="button"
                aria-pressed={isPicked("person", row.user._id)}
                onClick={() => toggle("person", row.user._id)}
                className={cn(columns, "w-full rounded-2xl px-2 py-2 text-start text-sm", isPicked("person", row.user._id) ? "bg-blue-50" : "hover:bg-slate-50")}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <PersonAvatar name={row.user.fullName} image={row.user.profileImage} className="h-8 w-8 text-caption" />
                  <span className="truncate font-medium text-slate-700">
                    <bdi>{row.user.fullName}</bdi>
                  </span>
                </span>
                {keys.map((key) => (
                  <span
                    key={key}
                    className={cn(
                      "text-center font-semibold text-slate-800",
                      key === "overdue" && (row.overdue ? "text-red-600" : "text-slate-300"),
                      active(key),
                    )}
                  >
                    {row[key]}
                  </span>
                ))}
                <span className="text-center text-slate-600">{row.seconds ? formatSpent(row.seconds, t) : "—"}</span>
              </button>
            ))}
            {!listed.length && <p className="p-6 text-center text-sm text-slate-400">{t("tasks.overview.noPeople")}</p>}
          </div>
        </section>
      </div>

      <div className="flex items-center gap-2">
        <h2 className="text-sm font-bold text-slate-800">
          <bdi>{title}</bdi> ({shown.length})
        </h2>
        {pick && (
          <button type="button" onClick={() => setPick(null)} className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-primary hover:bg-blue-100">
            {t("tasks.overview.clear")}
          </button>
        )}
      </div>
      {shown.length ? (
        <ListView {...views} tasks={shown} showPlace />
      ) : (
        <p className="rounded-3xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-400 max-md:rounded-[22px] max-md:border-0">{t("tasks.noTasks")}</p>
      )}
    </div>
  );
};

export default Overview;
