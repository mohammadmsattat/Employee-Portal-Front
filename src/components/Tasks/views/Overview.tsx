import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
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
  const [filter, setFilter] = useState<Filter>("open");
  const [personId, setPersonId] = useState("");

  const people = useMemo(() => {
    const rows = new Map<string, { user: any; open: number; overdue: number; done: number; seconds: number }>();
    const row = (user: any) => {
      if (!rows.has(user._id)) rows.set(user._id, { user, open: 0, overdue: 0, done: 0, seconds: 0 });
      return rows.get(user._id);
    };
    views.tasks.forEach((task) =>
      task.assignedTo?.forEach((user) => {
        const person = row(user);
        if (matches.open(task)) person.open += 1;
        if (matches.overdue(task)) person.overdue += 1;
        if (matches.done(task)) person.done += 1;
      }),
    );
    time.forEach(({ user, seconds }) => (row(user).seconds += seconds));
    return [...rows.values()].sort((a, b) => b.overdue - a.overdue || b.open - a.open);
  }, [views.tasks, time]);

  const ofPerson = (task: any) => !personId || task.assignedTo?.some((p) => p._id === personId);
  const shown = views.tasks.filter((task) => matches[filter](task) && ofPerson(task));
  const columns = "grid grid-cols-[minmax(0,1fr)_repeat(4,minmax(48px,80px))] items-center gap-2";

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
            onClick={() => setFilter(key)}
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

      {people.length > 0 && (
        <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white p-3">
          <div className="min-w-[440px]">
            <div className={cn(columns, "px-2 pb-2 text-[11px] font-semibold uppercase text-slate-400")}>
              <span>{t("tasks.overview.person")}</span>
              {["open", "overdue", "done", "time"].map((key) => (
                <span key={key} className="text-center">
                  {t(`tasks.overview.short.${key}`)}
                </span>
              ))}
            </div>
            {people.map((row) => (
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
                <span className="text-center font-semibold text-slate-800">{row.open}</span>
                <span className={cn("text-center font-semibold", row.overdue ? "text-red-600" : "text-slate-300")}>{row.overdue}</span>
                <span className="text-center font-semibold text-slate-800">{row.done}</span>
                <span className="text-center text-slate-600">{row.seconds ? formatSpent(row.seconds, t) : "—"}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <h2 className="text-sm font-bold text-slate-800">
        {t(`tasks.overview.${filter}`)} ({shown.length})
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
