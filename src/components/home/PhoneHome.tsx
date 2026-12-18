// The Home page on a phone: the numbers first, the live time card while working, small cards two in a row, then the tasks.
import PayCard from "./PayCard";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BarChart3, Calendar, LeaveIcon, RequestsIcon } from "@/components/icons";
import { timeText } from "@/components/attendance/AttendanceTimes";
import { cn } from "@/lib/utils";
import TaskDeck from "./TaskDeck";
import TodayStrip from "./TodayStrip";
import { addDays, dayKey, hoursText, weekStart } from "./dates";
import type { LayoutContext } from "@/components/layout/Layout";
import type { HomeRequest } from "@/hooks/home/useHome";
import type { LeaveBalance } from "@/lib/leaveBalance";
import type { MyTask } from "@/rtk/Tasks/globalDashboardApi";

type Props = {
  attendance: LayoutContext["attendance"];
  leaveBalances: LeaveBalance[];
  myRequests: HomeRequest[];
  approvals: HomeRequest[];
  approvalsCount: number;
  tasks: MyTask[];
};

const Tile = ({
  to,
  icon: Icon,
  title,
  attention,
  children,
}: {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  attention?: boolean;
  children: ReactNode;
}) => (
  <Link
    to={to}
    className={cn(
      "relative flex min-w-0 flex-col rounded-[22px] bg-white p-3.5 transition active:scale-[0.98]",
      attention && "before:absolute before:inset-y-4 before:start-0 before:w-1 before:rounded-full before:bg-amber-400",
    )}
  >
    <span className="flex items-center gap-1.5 text-caption font-medium uppercase tracking-wide text-muted-foreground">
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{title}</span>
    </span>
    {children}
  </Link>
);

const Value = ({ value, unit, color }: { value: ReactNode; unit?: ReactNode; color?: string }) => (
  <span className="mt-2 flex items-baseline gap-1.5">
    <span className={cn("text-[26px] font-light leading-none text-foreground", color)}>
      <bdi>{value}</bdi>
    </span>
    {unit && <span className="truncate text-caption text-muted-foreground"><bdi>{unit}</bdi></span>}
  </span>
);

const Bar = ({ share }: { share: number }) => (
  <span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-primary/10">
    <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(share, 1)) * 100}%` }} />
  </span>
);

export default function PhoneHome({ attendance, leaveBalances, myRequests, approvals, approvalsCount, tasks }: Props) {
  const { t, i18n } = useTranslation();
  const { summary, mode } = attendance;
  const running = mode === "Check-out";

  // redraw while checked in, so the time moves
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setTick((n) => n + 1), 15000);
    return () => window.clearInterval(timer);
  }, [running]);

  const todayKey = dayKey(new Date());

  // the live time card
  const shift = summary?.dailyDetails.find((day) => day.date === attendance.shiftDate);
  const worked = (running ? attendance.getDayDetails(attendance.shiftDate)?.workedHours : shift?.workedHours) ?? 0;
  const seconds = Math.floor(worked * 3600 + 0.001);
  const clock = [seconds / 3600, (seconds / 60) % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");
  const share = shift?.requiredHours ? Math.min(worked / shift.requiredHours, 1) : 0;
  const firstIn = attendance.todayRecords.find((log) => log.type === "Check-in");

  // leave
  const annual = leaveBalances.find((leave) => leave.typeKey === "annual");

  // this week
  const start = weekStart(new Date());
  const weekDays = Array.from({ length: 7 }, (_, i) => summary?.dailyDetails.find((day) => day.date === dayKey(addDays(start, i))));
  const weekWorked = weekDays.reduce((sum, day) => sum + (day?.workedHours ?? 0), 0);
  const weekTarget = weekDays.reduce((sum, day) => sum + (day?.requiredHours ?? 0), 0);
  const hours = (n: number) => t("attendance.units.hoursShort", { n: Math.round(n * 10) / 10 });

  // requests
  const waiting = myRequests.filter((request) => request.status === "pending").length + approvalsCount;

  // calendar: what is due today and what comes next
  const range = (task: MyTask) => {
    const from = task.startDate || task.dueDate;
    const to = task.dueDate || task.startDate;
    if (!from || !to) return null;
    const [a, b] = [dayKey(new Date(from)), dayKey(new Date(to))];
    return a <= b ? { from: a, to: b } : { from: b, to: a };
  };
  const dated = tasks.flatMap((task) => {
    const r = range(task);
    return r ? [{ task, ...r }] : [];
  });
  const dueToday = dated.filter((item) => item.from <= todayKey && item.to >= todayKey).length;
  const next = dated.filter((item) => item.from > todayKey).sort((a, b) => (a.from < b.from ? -1 : 1))[0];

  const tasksDue = tasks.filter((task) => task.dueDate && dayKey(new Date(task.dueDate)) <= todayKey).length;

  return (
    <div className="mt-3 space-y-2.5">
      <TodayStrip tasksDue={tasksDue} pending={waiting} leaveLeft={annual ? annual.remainingDays : "—"} />

      {running && (
        <Link to="/attendance" className="flex items-center gap-4 rounded-[26px] bg-[#111827] p-4 ring-1 ring-white/10">
          <div className="relative h-[84px] w-[84px] shrink-0">
            <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
              <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3" stroke="#2b3347" />
              {share > 0 && (
                <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3" strokeLinecap="round" stroke="#7aa2ff" strokeDasharray={`${share * 97.4} 97.4`} />
              )}
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-label font-semibold text-[#fff]">
              <bdi>{Math.round(share * 100)}%</bdi>
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-caption font-medium uppercase tracking-wide text-[#9fb3e8]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#4ade80]" />
              {t("home.phone.workingNow")}
            </span>
            <span dir="ltr" className="mt-1 block text-[34px] font-light tabular-nums leading-none text-[#fff]">{clock}</span>
            <span className="mt-1.5 block truncate text-caption text-[#aab3c7]">
              {firstIn && <bdi>{t("home.phone.inAt", { time: timeText(firstIn) })}</bdi>}
              {firstIn && shift?.requiredHours ? " · " : ""}
              {shift?.requiredHours ? <bdi>{t("home.phone.required", { time: hoursText(shift.requiredHours) })}</bdi> : null}
            </span>
          </div>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <Tile to="/requests?kind=leave" icon={LeaveIcon} title={t("home.leaveBalance")}>
          <Value value={annual ? annual.remainingDays : "—"} unit={annual ? `/ ${annual.totalAllowed}` : undefined} />
          <Bar share={annual?.totalAllowed ? annual.remainingDays / annual.totalAllowed : 0} />
        </Tile>

        <Tile to="/attendance" icon={BarChart3} title={t("home.myWeek")}>
          <Value value={hours(weekWorked)} unit={weekTarget > 0 ? `/ ${hours(weekTarget)}` : undefined} />
          <Bar share={weekTarget > 0 ? weekWorked / weekTarget : 0} />
        </Tile>

        <Tile to="/requests" icon={RequestsIcon} title={t("requests.title")} attention={waiting > 0}>
          <Value value={waiting || myRequests.length} unit={waiting ? t("home.strip.pending") : undefined} color={waiting ? "text-amber-600" : undefined} />
          <span className="mt-2.5 block truncate text-caption text-muted-foreground">
            {myRequests.length ? t("home.phone.requestsTotal", { count: myRequests.length }) : t("home.noRequests")}
          </span>
        </Tile>

        <Tile to="/tasks" icon={Calendar} title={new Date().toLocaleDateString(i18n.language, { month: "long" })}>
          <Value value={dueToday} unit={t("home.phone.dueToday")} />
          <span className="mt-2.5 block truncate text-caption text-muted-foreground">
            {next ? t("home.phone.next", { title: next.task.title }) : t("home.nothingDueToday")}
          </span>
        </Tile>
      </div>

      <PayCard />

      <TaskDeck tasks={tasks} approvals={approvals} approvalsCount={approvalsCount} />
    </div>
  );
}
