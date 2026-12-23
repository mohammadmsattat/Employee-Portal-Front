import { Fragment, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronRight, Trash2 } from "@/components/icons";
import StatusDropdown from "@/components/Tasks/StatusDropdown";
import PriorityDropdown from "@/components/Tasks/PriorityDropdown";
import { StatusBadge, PriorityBadge } from "@/components/Tasks/TaskBadges";
import { useIsPhone } from "@/components/home/HomeCard";
import { cn } from "@/lib/utils";
import { Counts, DueDate, People, Place, TaskMenu } from "./parts";
import { TASK_GROUPS, taskGroup, type TaskViewProps } from "./taskMeta";

const PHONE_STEP = 8;

/** A table on wide screens, rows of cards on small ones. */
const ListView = (props: TaskViewProps) => {
  const { t } = useTranslation();
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const phone = useIsPhone();
  const [shown, setShown] = useState(PHONE_STEP);

  // phone: overdue first, then today, later and done; only a few at a time
  const ordered = phone ? [...props.tasks].sort((a, b) => TASK_GROUPS.indexOf(taskGroup(a)) - TASK_GROUPS.indexOf(taskGroup(b))) : props.tasks;
  const rows = phone ? ordered.slice(0, shown) : ordered;

  return (
    <div className="stagger max-h-[70vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white max-md:max-h-none max-md:overflow-visible max-md:rounded-none max-md:border-0 max-md:bg-transparent">
      <div className="sticky top-0 z-10 hidden bg-white grid-cols-[minmax(0,1fr)_130px_130px_140px_190px_40px] gap-3 border-b border-slate-100 px-4 py-3 text-xs font-semibold text-slate-400 lg:grid">
        <span>{t("tasks.title")}</span>
        <span>{t("tasks.assignTo")}</span>
        <span>{t("tasks.priority")}</span>
        <span>{t("tasks.status")}</span>
        <span>{t("tasks.dueDate")}</span>
        <span />
      </div>

      {rows.map((task, index) => {
        const perms = props.permsFor(task);
        const subTasks = task.subTasks || [];
        const expanded = openIds[task._id];
        const locked = !perms.canUpdateTask || task.isArchived;

        return (
          <Fragment key={task._id}>
            {phone && (index === 0 || taskGroup(rows[index - 1]) !== taskGroup(task)) && (
              <p className="px-1.5 pb-1.5 pt-3 text-caption font-medium uppercase tracking-wide text-muted-foreground">{t(`tasks.phone.${taskGroup(task)}`)}</p>
            )}
            <div
              onClick={() => props.onOpen(task)}
              className={cn(
                "grid cursor-pointer grid-cols-[minmax(0,1fr)_40px] items-center gap-x-3 gap-y-2 max-md:gap-y-1 border-b border-slate-100 px-4 py-3 hover:bg-slate-50 max-md:mb-2 max-md:rounded-[22px] max-md:border-0 max-md:bg-white max-md:px-4 max-md:py-4 lg:grid-cols-[minmax(0,1fr)_130px_130px_140px_190px_40px]",
                props.highlightedTaskId === task._id && "bg-blue-50",
                task.projectLock && "opacity-60 grayscale",
              )}
            >
              <div className="flex min-w-0 items-start gap-2">
                <button
                  type="button"
                  aria-label={t("tasks.subtasks")}
                  onClick={(event) => {
                    event.stopPropagation();
                    setOpenIds((ids) => ({ ...ids, [task._id]: !expanded }));
                  }}
                  className={cn("mt-0.5 shrink-0 text-slate-400", !subTasks.length && "invisible max-md:hidden")}
                >
                  {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4 rtl:rotate-180" />}
                </button>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {task.title}
                    {task.isArchived && (
                      <span className="ms-2 rounded-full bg-amber-100 px-2 py-0.5 text-caption text-amber-700">
                        {t("tasks.archived")}
                      </span>
                    )}
                  </p>
                  {props.showPlace && <Place task={task} />}
                  <Counts task={task} />
                </div>
              </div>

              <div className="col-start-1 row-start-2 flex flex-wrap items-center gap-2 ps-6 max-md:ps-0 lg:contents">
                <People people={task.assignedTo} />
                <div onClick={(event) => event.stopPropagation()}>
                  <PriorityDropdown
                    priority={task.priority}
                    disabled={locked}
                    onChange={(priority) => props.onPriority(task, priority)}
                  />
                </div>
                <div onClick={(event) => event.stopPropagation()}>
                  <StatusDropdown
                    status={task.status}
                    disabled={locked || perms.canWork === false || task.stageWaiting}
                    onChange={(status) => props.onStatus(task, status)}
                  />
                </div>
                <DueDate task={task} />
              </div>

              <div className="col-start-2 row-start-1 lg:col-start-auto lg:row-start-auto">
                <TaskMenu {...props} task={task} />
              </div>
            </div>

            {expanded &&
              subTasks.map((sub: any) => (
                <div
                  key={sub._id}
                  onClick={() => props.onOpenSubTask(sub, task)}
                  className="flex cursor-pointer flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/60 py-2 pe-4 ps-12 hover:bg-slate-100 max-md:mb-2 max-md:rounded-2xl max-md:border-0 max-md:bg-white/70"
                >
                  <span
                    className={cn(
                      "min-w-0 flex-1 truncate text-sm",
                      sub.status === "done" ? "text-slate-400 line-through" : "text-slate-700",
                    )}
                  >
                    {sub.title}
                  </span>
                  <People people={sub.assignedTo} />
                  <PriorityBadge priority={sub.priority} />
                  <StatusBadge status={sub.status} />
                  <DueDate task={sub} />
                  {perms.canDeleteTask && (
                    <button
                      type="button"
                      aria-label={t("tasks.delete")}
                      onClick={(event) => {
                        event.stopPropagation();
                        props.onDeleteSubTask(sub, task);
                      }}
                      className="rounded-lg p-1.5 text-red-500 hover:bg-white"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
          </Fragment>
        );
      })}

      {phone && ordered.length > shown && (
        <button type="button" onClick={() => setShown(shown + PHONE_STEP)} className="mt-1 block h-12 w-full rounded-full bg-white text-label font-semibold text-primary">
          {t("tasks.phone.showMore")}
        </button>
      )}
    </div>
  );
};

export default ListView;
