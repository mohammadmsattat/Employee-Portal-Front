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

const Home = () => {
  const { t, i18n } = useTranslation();
  const { openAttendanceModal, openModal, attendance } = useOutletContext<LayoutContext>();
  const { user, leaveBalances, myRequests, pendingCount, approvals, approvalsCount, myTasks, tasksFailed } = useHome();

  const firstName = user?.fullName?.split(" ")[0] ?? "";
  const annual = leaveBalances.find((leave) => leave.typeKey === "annual");

  const numbers = [
    { label: t("home.leaveDays"), value: annual?.remainingDays },
    { label: t("home.pending"), value: pendingCount },
    { label: t("home.openTasks"), value: myTasks?.total },
  ];

  const quickRequests = [
    { type: "leave" as const, label: t("buttons.requestLeave") },
    { type: "overtime" as const, label: t("buttons.requestOvertime") },
    { type: "advance" as const, label: t("buttons.requestAdvance") },
  ];

  return (
    <div className="py-1">
      {/* Greeting, quick requests and the headline numbers */}
      <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-caption text-muted-foreground md:hidden">
            {new Date().toLocaleDateString(i18n.language, { weekday: "long", day: "numeric", month: "long" })}
          </p>
          {/* phones already greet in the top header */}
          <h1 className="mt-1 hidden text-[40px] font-medium leading-tight tracking-[-0.03em] text-foreground md:block">
            {t("homePage.welcome")}, <span className="font-bold">{firstName}</span>
          </h1>
          <div className="mt-3 hidden flex-wrap gap-2 md:flex">
            {quickRequests.map(({ type, label }, i) => (
              <button
                key={type}
                type="button"
                onClick={() => openModal(type)}
                className={`flex h-11 items-center gap-2 rounded-full px-5 text-label font-semibold transition ${
                  i === 0 ? "bg-primary text-white hover:bg-portal-hover" : "border border-primary/30 bg-white/60 text-primary hover:bg-white"
                }`}
              >
                <Plus className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <dl className="stagger grid grid-cols-3 gap-2 md:flex md:gap-8">
          {numbers.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse items-center rounded-3xl bg-white/60 px-2 py-3 text-center md:items-start md:bg-transparent md:p-0 md:text-start">
              <dt className="text-caption text-muted-foreground">{label}</dt>
              <dd className="text-display font-light leading-tight text-foreground md:text-[56px]">{value ?? "–"}</dd>
            </div>
          ))}
        </dl>
      </header>

      {/* Four columns on a laptop: the card stack takes the last one, the calendar two */}
      <div className="stagger mt-5 grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-4">
        <AttendanceCard attendance={attendance} openAttendanceModal={openAttendanceModal} className="xl:order-3" />
        <TaskDeck
          tasks={myTasks?.tasks ?? []}
          approvals={approvals}
          approvalsCount={approvalsCount}
          className="xl:order-4 xl:row-span-2"
        />
        <LeaveCard balances={leaveBalances} className="order-3 xl:order-1" />
        <WeekCard summary={attendance.summary} className="order-4 xl:order-2" />
        <HomeCard title={t("home.myRequests")} to="/requests" className="order-6 xl:order-5">
          {myRequests.length ? <RequestRows requests={myRequests.slice(0, 4)} /> : <Empty text={t("home.noRequests")} />}
        </HomeCard>
        <CalendarCard tasks={myTasks?.tasks ?? []} failed={tasksFailed} className="order-5 md:col-span-2 xl:order-6" />
      </div>
    </div>
  );
};

export default Home;
