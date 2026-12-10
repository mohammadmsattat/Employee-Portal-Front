import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import HomeCard, { Empty } from "./HomeCard";
import { TasksIcon } from "@/components/icons";
import type { MyTasks } from "@/rtk/Tasks/globalDashboardApi";

export default function TasksCard({ data, failed, className }: { data?: MyTasks; failed?: boolean; className?: string }) {
  const { t, i18n } = useTranslation();

  return (
    <HomeCard title={t("home.myTasks")} to="/tasks" className={className}>
      {failed ? (
        <Empty text={t("home.tasksFailed")} />
      ) : !data?.tasks.length ? (
        <Empty text={t("home.noTasks")} />
      ) : (
        <>
          {data.overdue > 0 && (
            <p className="mb-2 text-caption font-semibold text-destructive">{t("home.overdue", { count: data.overdue })}</p>
          )}
          <ul className="space-y-2">
            {data.tasks.map((task) => {
              const late = !!task.dueDate && new Date(task.dueDate) < new Date();

              return (
                <li key={task._id}>
                  <Link to="/tasks" className="flex items-center gap-3 rounded-2xl bg-white px-3 py-2.5 transition hover:bg-secondary">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${late ? "bg-red-50 text-destructive" : "bg-secondary text-primary"}`}>
                      <TasksIcon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-label font-semibold text-foreground">{task.title}</span>
                      <span className={`block truncate text-caption ${late ? "text-destructive" : "text-muted-foreground"}`}>
                        {task.dueDate
                          ? new Date(task.dueDate).toLocaleDateString(i18n.language, { day: "numeric", month: "short" })
                          : t("home.noDueDate")}
                        {task.workspace?.name ? ` · ${task.workspace.name}` : ""}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </HomeCard>
  );
}
