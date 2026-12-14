import { useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import AttendanceCard from "@/components/home/AttendanceCard";
import CalendarCard from "@/components/home/CalendarCard";
import HomeCard, { Empty } from "@/components/home/HomeCard";
import LeaveCard from "@/components/home/LeaveCard";
import RequestRows from "@/components/home/RequestRows";
import TaskDeck from "@/components/home/TaskDeck";
import WeekCard from "@/components/home/WeekCard";
import { Plus } from "@/components/icons";
import type { LayoutContext } from "@/components/layout/Layout";
import { useHome } from "@/hooks/home/useHome";
import { useCardOpen } from "@/hooks/useCardOpen";

const Home = () => {
  const { t, i18n } = useTranslation();
  const { openAttendanceModal, openModal, attendance } = useOutletContext<LayoutContext>();
  const { user, leaveBalances, myRequests, approvals, approvalsCount, myTasks, tasksFailed } = useHome();

  const firstName = user?.fullName?.split(" ")[0] ?? "";
  // an open card grows downward and only pushes the card under it (see .home-grid in index.css)
  // (only when the card really has something more to show)
  const leaveOpen = useCardOpen("leave") && leaveBalances.some((leave) => leave.typeKey !== "annual" && leave.totalAllowed > 0);
  const requestsOpen = useCardOpen("requests") && myRequests.length > 2;
  const trackerOpen = useCardOpen("attendance");

  const quickRequests = [
    { type: "leave" as const, label: t("buttons.requestLeave") },
    { type: "overtime" as const, label: t("buttons.requestOvertime") },
    { type: "advance" as const, label: t("buttons.requestAdvance") },
  ];

  return (
    <div className="home-fit py-1">
      {/* Greeting on the left, the quick requests on the right: one line */}
      <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="text-caption text-muted-foreground md:hidden">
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

      {/* Four columns on a laptop: the card stack takes the last one, the calendar two */}
      <div className="home-grid stagger mt-4 grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_1.05fr]" data-leave={leaveOpen} data-requests={requestsOpen} data-tracker={trackerOpen}>
        <AttendanceCard attendance={attendance} openAttendanceModal={openAttendanceModal} className="slot-tracker xl:order-3" />
        <TaskDeck
          tasks={myTasks?.tasks ?? []}
          approvals={approvals}
          approvalsCount={approvalsCount}
          className="slot-deck xl:order-4 xl:row-span-2"
        />
        <LeaveCard balances={leaveBalances} className="slot-leave order-3 xl:order-1" />
        <WeekCard summary={attendance.summary} className="slot-week order-4 xl:order-2" />
        <HomeCard
          title={t("home.myRequests")}
          to="/requests"
          id="requests"
          more={myRequests.length > 2 ? <RequestRows requests={myRequests.slice(2, 4)} /> : undefined}
          className="slot-requests order-6 xl:order-5"
        >
          {myRequests.length ? <RequestRows requests={myRequests.slice(0, 2)} /> : <Empty text={t("home.noRequests")} />}
        </HomeCard>
        <CalendarCard tasks={myTasks?.tasks ?? []} failed={tasksFailed} className="slot-calendar order-5 md:col-span-2 xl:order-6" />
      </div>
    </div>
  );
};

export default Home;
