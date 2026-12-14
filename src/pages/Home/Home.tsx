import { useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import AttendanceCard from "@/components/home/AttendanceCard";
import CalendarCard from "@/components/home/CalendarCard";
import HomeCard, { Empty } from "@/components/home/HomeCard";
import LeaveCard from "@/components/home/LeaveCard";
import RequestRows from "@/components/home/RequestRows";
import TaskDeck from "@/components/home/TaskDeck";
import TodayStrip from "@/components/home/TodayStrip";
import WeekCard from "@/components/home/WeekCard";
import { dayKey } from "@/components/home/dates";
import { Plus, RequestsIcon } from "@/components/icons";
import type { LayoutContext } from "@/components/layout/Layout";
import { useHome } from "@/hooks/home/useHome";

const Home = () => {
  const { t, i18n } = useTranslation();
  const { openAttendanceModal, openModal, attendance } = useOutletContext<LayoutContext>();
  const { user, leaveBalances, myRequests, approvals, approvalsCount, myTasks, tasksFailed } = useHome();

  const annual = leaveBalances.find((leave) => leave.typeKey === "annual");
  const today = dayKey(new Date());
  const tasksDue = (myTasks?.tasks ?? []).filter((task) => task.dueDate && dayKey(new Date(task.dueDate)) <= today).length;
  const pendingMine = myRequests.filter((request) => request.status === "pending").length;
  const waiting = pendingMine + approvalsCount;

  const firstName = user?.fullName?.split(" ")[0] ?? "";
  const quickRequests = [
    { type: "leave" as const, label: t("buttons.requestLeave") },
    { type: "overtime" as const, label: t("buttons.requestOvertime") },
    { type: "advance" as const, label: t("buttons.requestAdvance") },
  ];

  return (
    <div className="py-1">
      {/* Greeting on the left, the quick requests on the right: one line */}
      <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="hidden text-caption text-muted-foreground">
          {new Date().toLocaleDateString(i18n.language, { weekday: "long", day: "numeric", month: "long" })}
        </p>
        {/* phones already greet in the top header */}
        <h1 className="hidden text-[40px] font-medium leading-tight tracking-[-0.03em] text-foreground md:block">
          {t("homePage.welcome")}, <span className="font-bold">{firstName}</span>
        </h1>
        <div className="hidden flex-wrap gap-2 md:flex">
          {quickRequests.map(({ type, label }, i) => (
            <button
              key={type}
              type="button"
              onClick={() => openModal(type)}
              className={`flex h-12 items-center gap-2 rounded-full px-5 text-label font-semibold transition ${
                i === 0 ? "bg-primary text-white shadow-pill hover:bg-portal-hover" : "border border-slate-300/70 bg-white/60 text-foreground hover:bg-white"
              }`}
            >
              <Plus className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Laptop: the left column, the middle block and the card stack. Small cards, details on demand.
          A card that opens grows downward and only pushes the card under it.
          Below a laptop the wrappers disappear (contents) and the cards stack in their own order. */}
      <div className="mt-3 md:hidden">
        <TodayStrip tasksDue={tasksDue} pending={waiting} leaveLeft={annual ? annual.remainingDays : "—"} />
      </div>

      <div className="stagger mt-2.5 grid items-stretch gap-2.5 md:mt-4 md:gap-4 md:grid-cols-2 xl:grid-cols-[1fr_2fr_1.05fr]">
        <div className="contents xl:flex xl:flex-col xl:gap-4">
          <LeaveCard balances={leaveBalances} className="order-3 xl:order-1" />
          <HomeCard
            title={t("home.myRequests")}
            to="/requests"
            id="requests"
            icon={RequestsIcon}
            summary={<bdi>{waiting ? t("home.pendingCount", { count: waiting }) : myRequests.length}</bdi>}
            attention={waiting > 0}
            more={myRequests.length > 2 ? <RequestRows requests={myRequests.slice(2, 4)} /> : undefined}
            className="order-6 xl:order-2"
          >
            {myRequests.length ? <RequestRows requests={myRequests.slice(0, 2)} /> : <Empty text={t("home.noRequests")} />}
          </HomeCard>
        </div>

        <div className="contents xl:grid xl:grid-cols-2 xl:grid-rows-[auto_1fr] xl:gap-4">
          <WeekCard summary={attendance.summary} className="order-4 xl:order-1" />
          <AttendanceCard attendance={attendance} openAttendanceModal={openAttendanceModal} className="xl:order-2" />
          <CalendarCard tasks={myTasks?.tasks ?? []} failed={tasksFailed} className="order-5 md:col-span-2 xl:order-3" />
        </div>

        <TaskDeck tasks={myTasks?.tasks ?? []} approvals={approvals} approvalsCount={approvalsCount} />
      </div>
    </div>
  );
};

export default Home;
