import { Fragment, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { AlignLeft, ArrowLeft, CalendarDays, Check, Clock3, ListTodo, MoreHorizontal, Pause, Play, Plus, Trash2, X } from "@/components/icons";
import { usePersistentTaskTimer } from "@/hooks/Tasks/DetailsModels/TaskMenuActions/usePersistentTaskTimer";
import { useIsPhone } from "@/components/home/HomeCard";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useScrollLock } from "@/hooks/useScrollLock";
import StatusDropdown from "@/components/Tasks/StatusDropdown";
import PriorityDropdown from "@/components/Tasks/PriorityDropdown";
import AttachmentSection from "@/components/Tasks/Attachments/AttachmentSection";
import { useGetTaskByIdQuery, useUpdateTaskMutation } from "@/rtk/Tasks/tasksApi";
import { useGetSubTaskByIdQuery, useUpdateSubTaskMutation } from "@/rtk/Tasks/subTasksApi";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { dayOf, outsideLimits, type DateLimits } from "@/utils/dateLimits";
import { People } from "@/components/Tasks/views/parts";
import Assignees from "./Assignees";
import ChecklistSection from "./ChecklistSection";
import TimeSection, { formatSpent } from "./TimeSection";
import { useGetEntityTimeQuery } from "@/rtk/Tasks/timeTrackingApi";
import { useGetCommentsQuery } from "@/rtk/Tasks/commentsApi";
import { isOverdue } from "@/components/Tasks/views/taskMeta";
import ActivitySection from "./ActivitySection";
import ProjectLockNote from "@/components/Tasks/ProjectLockNote";
import { Section, inputClass } from "./Section";

type Tab = "details" | "files" | "time" | "comments";

const toDay = (value?: string) => dayOf(value);

type Props = {
  taskId: string;
  subTaskId?: string | null;
  listId: string;
  place?: string;
  permissions: { canCreateTask: boolean; canUpdateTask: boolean; canDeleteTask: boolean; canUpdateDates: boolean; canWork?: boolean };
  onClose: () => void;
  onOpenSubTask: (subTaskId: string) => void;
  onBackToTask: () => void;
  onAddSubTask: (task: any) => void;
  onDelete: (entity: any) => void;
  onChanged: () => unknown;
};

/** The one place to read and change a task or subtask. Every change saves at once. */
/** Phone: start or pause the timer without scrolling down to the Time section. */
const PhoneTimerButton = ({ entityId }: { entityId: string }) => {
  const { t } = useTranslation();
  const { isRunning, formattedTime, start, pause } = usePersistentTaskTimer(entityId);
  return (
    <button
      type="button"
      onClick={isRunning ? pause : start}
      aria-label={t("tasks.startTimer")}
      className={`pointer-events-auto flex h-[52px] shrink-0 items-center justify-center gap-2 rounded-full px-5 text-body font-semibold shadow-pill transition active:scale-[0.98] ${
        isRunning ? "bg-destructive text-[#fff]" : "bg-[hsl(223_52%_42%)] text-[#fff]"
      }`}
    >
      {isRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
      <span dir="ltr" className="tabular-nums">{isRunning ? formattedTime : t("tasks.phone.timer")}</span>
    </button>
  );
};

const TaskPanel = ({ taskId, subTaskId, listId, place, permissions: allowed, ...props }: Props) => {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const phone = useIsPhone();
  useScrollLock();

  const taskQuery = useGetTaskByIdQuery({ listId, id: taskId }, { skip: !listId, refetchOnMountOrArgChange: true });
  const subQuery = useGetSubTaskByIdQuery(
    { taskId, subTaskId: subTaskId || "" },
    { skip: !subTaskId, refetchOnMountOrArgChange: true },
  );
  const [updateTask] = useUpdateTaskMutation();
  const [updateSubTask] = useUpdateSubTaskMutation();
  // Nothing can change in a cancelled or closed project
  const lock = taskQuery.currentData?.data?.projectLock;
  const permissions = lock
    ? { canCreateTask: false, canUpdateTask: false, canDeleteTask: false, canUpdateDates: false, canWork: false }
    : allowed;

  const query = subTaskId ? subQuery : taskQuery;
  const entity = query.currentData?.data;

  const time = useGetEntityTimeQuery({ taskId, subTaskId: subTaskId || undefined }, { refetchOnMountOrArgChange: true });
  const comments = useGetCommentsQuery(subTaskId ? { subTaskId } : { taskId }, { refetchOnMountOrArgChange: true });

  const [tab, setTab] = useState<Tab>("details");
  useEffect(() => setTab("details"), [taskId, subTaskId]);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    setTitle(entity?.title || "");
    setDescription(entity?.description || "");
  }, [entity?._id, entity?.title, entity?.description]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // A window or menu opened on top of the panel handles Escape itself
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelectorAll('[role="dialog"]').length > 1) return;
      props.onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [props.onClose]);

  const run = async (request: () => Promise<unknown>) => {
    try {
      await request();
      query.refetch();
      if (subTaskId) taskQuery.refetch();
      await props.onChanged();
      return true;
    } catch (error: any) {
      toast({ title: t("tasks.actionFailed"), description: error?.data?.message, variant: "destructive" });
      return false;
    }
  };

  const save = (data: Record<string, unknown>) =>
    run(() =>
      subTaskId
        ? updateSubTask({ taskId, subTaskId, data }).unwrap()
        : updateTask({ listId, id: taskId, data }).unwrap(),
    );

  const canEdit = permissions.canUpdateTask && !taskQuery.currentData?.data?.isArchived;
  const canDates = canEdit && permissions.canUpdateDates;
  const waiting = Boolean(taskQuery.currentData?.data?.stageWaiting);
  const canWork = canEdit && permissions.canWork !== false && !waiting;

  const saveTitle = () => {
    const value = title.trim();
    if (!value) return setTitle(entity.title);
    if (value !== entity.title) save({ title: value });
  };

  const limits: DateLimits = taskQuery.currentData?.data?.dateLimits;

  const saveDate = (key: "startDate" | "dueDate", value: string) => {
    const start = key === "startDate" ? value : toDay(entity.startDate);
    const due = key === "dueDate" ? value : toDay(entity.dueDate);
    if (start && due && due < start) {
      toast({ title: t("tasks.dueBeforeStart"), variant: "destructive" });
      return;
    }
    if (value && outsideLimits(value, limits)) {
      toast({ title: t("tasks.projectDates", { from: limits?.min || "—", to: limits?.max || "—" }), variant: "destructive" });
      return;
    }
    save({ [key]: value || null });
  };

  const fact = (label: string, value: React.ReactNode, className?: string) => (
    <div className={cn("min-w-0 rounded-2xl bg-slate-50 px-3 py-2", className)}>
      <p className="mb-1 text-caption font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      {value}
    </div>
  );

  const subTasks: any[] = taskQuery.currentData?.data?.subTasks || [];

  // Subtasks and checklist items together show how far the work is
  const parts = [
    ...(subTaskId ? [] : subTasks.map((sub) => sub.status === "done")),
    ...(entity?.checklist || []).map((item) => Boolean(item.isDone)),
  ];
  const total = parts.length;
  const done = parts.filter(Boolean).length;

  const commentCount = (Array.isArray(comments.data) ? comments.data : comments.data?.data || []).length;
  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "details", label: t("tasks.details") },
    ...(subTaskId ? [] : [{ key: "files" as Tab, label: t("tasks.files"), count: entity?.attachments?.length }]),
    { key: "time", label: t("tasks.time") },
    { key: "comments", label: t("tasks.comments"), count: commentCount },
  ];

  // rendered on the page body: inside a blurred or animated block (the project page)
  // "fixed" would be measured from that block, not from the screen
  return createPortal(
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-[#020617]/40" onClick={props.onClose} />
      <aside
        role="dialog"
        aria-label={entity?.title || t("tasks.title")}
        className="absolute inset-0 flex flex-col overflow-hidden bg-white shadow-2xl max-sm:[background:var(--page-gradient)] sm:inset-y-4 sm:end-4 sm:start-auto sm:w-1/2 sm:min-w-[560px] sm:max-w-[820px] sm:rounded-3xl"
      >
        {phone && (
          <header className="flex items-center gap-2 px-3 pb-1 pt-3">
            <button type="button" onClick={subTaskId ? props.onBackToTask : props.onClose} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-foreground" aria-label={t(subTaskId ? "tasks.backToTask" : "tasks.close")}>
              {subTaskId ? <ArrowLeft className="h-[18px] w-[18px] rtl:rotate-180" /> : <X className="h-[18px] w-[18px]" />}
            </button>
            <p className="flex h-10 min-w-0 flex-1 items-center rounded-full bg-white px-4 text-caption text-muted-foreground">
              <span className="truncate">
                {place}
                {subTaskId && taskQuery.currentData?.data?.title ? ` · ${taskQuery.currentData.data.title}` : ""}
              </span>
            </p>
            {entity && permissions.canDeleteTask && (
              <Popover>
                <PopoverTrigger asChild>
                  <button type="button" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-foreground" aria-label={t("tasks.more")}>
                    <MoreHorizontal className="h-[18px] w-[18px]" />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="z-[70] w-48 rounded-2xl p-1.5">
                  <button type="button" onClick={() => props.onDelete(entity)} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-start text-sm font-semibold text-red-600 hover:bg-red-50">
                    <Trash2 className="h-4 w-4" />
                    {t("tasks.delete")}
                  </button>
                </PopoverContent>
              </Popover>
            )}
          </header>
        )}

        <header className={cn("flex items-center gap-2 px-4 py-3 sm:px-6", phone && "hidden")}>
          {subTaskId && (
            <button type="button" onClick={props.onBackToTask} className="rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label={t("tasks.backToTask")}>
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            </button>
          )}
          <p className="min-w-0 flex-1 truncate text-xs text-slate-400">
            {place}
            {subTaskId && taskQuery.currentData?.data?.title ? ` · ${taskQuery.currentData.data.title}` : ""}
          </p>
          {entity && permissions.canDeleteTask && (
            <button type="button" onClick={() => props.onDelete(entity)} className="rounded-full p-2 text-red-500 hover:bg-red-50" aria-label={t("tasks.delete")}>
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button type="button" onClick={props.onClose} className="rounded-full bg-white/70 p-2 text-slate-600 hover:bg-white" aria-label={t("tasks.close")}>
            <X className="h-4 w-4" />
          </button>
        </header>

        {!entity ? (
          <p className="p-6 text-sm text-slate-400">{query.isError ? t("tasks.loadFailed") : t("tasks.loading")}</p>
        ) : (
          <div key={entity._id} className="flex-1 overflow-y-auto overscroll-contain max-sm:pb-28">
            <div className="px-4 pb-3 sm:px-6">
              <input
                value={title}
                readOnly={!canEdit}
                onChange={(event) => setTitle(event.target.value)}
                onBlur={() => canEdit && saveTitle()}
                onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
                aria-label={t("tasks.title")}
                className={cn(
                  "mb-2 w-full rounded-xl border border-transparent bg-transparent px-2 py-1 text-xl font-bold text-slate-900 outline-none -mx-2 max-sm:mt-3 max-sm:text-[26px] max-sm:font-light max-sm:tracking-[-0.02em]",
                  canEdit && "hover:border-slate-200 focus:border-primary",
                )}
              />

              <div className="flex flex-wrap items-center gap-2">
                <StatusDropdown status={entity.status} size="md" disabled={!canWork} onChange={(status) => save({ status })} />
                <PriorityDropdown priority={entity.priority} size="md" disabled={!canEdit} onChange={(priority) => save({ priority })} />
                {isOverdue(entity) && (
                  <span className="rounded-full bg-red-500 px-3 py-1.5 text-xs font-semibold text-white">{t("tasks.overdue")}</span>
                )}
              </div>
              {lock && <ProjectLockNote lock={lock} className="mt-3" />}
              {waiting && !lock && <p className="text-label text-slate-500">{t("projectDetails.stageTasksPlanning")}</p>}

              {phone && (
                <div className="mt-4 space-y-1.5">
                  {total > 0 && (
                    <div className="px-1">
                      <p className="flex justify-between pb-1 text-caption text-muted-foreground">
                        <span>{t("tasks.progress")}</span>
                        <bdi>{`${done}/${total}`}</bdi>
                      </p>
                      <div className="h-8 overflow-hidden rounded-full bg-white/70">
                        <div className="flex h-full items-center rounded-full bg-[hsl(223_52%_42%)] px-3 text-label font-semibold text-[#fff] animate-bar ltr:origin-left rtl:origin-right" style={{ width: `${Math.max((done / total) * 100, 14)}%` }}>
                          <bdi>{Math.round((done / total) * 100)}%</bdi>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-1.5 pt-1.5">
                    {(["dueDate", "startDate"] as const).map((key) => {
                      const value = toDay(entity[key]);
                      const late = key === "dueDate" && isOverdue(entity);
                      const when = value ? new Date(`${value}T12:00:00`) : null;
                      return (
                        // the picker is the invisible input on top, so the date reads the same in both languages
                        <label key={key} className="relative flex min-w-0 items-center gap-3 rounded-[20px] bg-white p-3">
                          <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", late ? "bg-destructive/15 text-destructive" : "bg-secondary text-primary")}>
                            <CalendarDays className="h-[18px] w-[18px]" />
                          </span>
                          <span className="min-w-0 text-start">
                            <span className="block truncate text-caption text-muted-foreground">{t(`tasks.${key}`)}</span>
                            <span className={cn("block truncate text-[17px] font-medium leading-tight", late ? "text-destructive" : "text-foreground", !when && "text-muted-foreground")}>
                              <bdi>{when ? when.toLocaleDateString(i18n.language, { day: "numeric", month: "short" }) : "—"}</bdi>
                            </span>
                            {when && (
                              <span className="block text-caption text-muted-foreground">
                                <bdi>{`${when.toLocaleDateString(i18n.language, { weekday: "short" })} · ${when.getFullYear()}`}</bdi>
                              </span>
                            )}
                          </span>
                          <input
                            type="date"
                            value={value}
                            min={(key === "dueDate" && toDay(entity.startDate)) || limits?.min || undefined}
                            max={limits?.max || undefined}
                            disabled={!canDates}
                            onChange={(event) => saveDate(key, event.target.value)}
                            aria-label={t(`tasks.${key}`)}
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
                          />
                        </label>
                      );
                    })}
                    <div className="col-span-2 rounded-[20px] bg-white p-3">
                      <p className="pb-1.5 text-caption text-muted-foreground">{t("tasks.assignTo")}</p>
                      <Assignees listId={listId} people={entity.assignedTo || []} canEdit={canEdit} onChange={(assignedTo) => save({ assignedTo })} />
                    </div>
                    <button type="button" onClick={() => setTab("time")} className="col-span-2 flex items-center gap-2.5 rounded-[20px] bg-white p-3 text-start">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                        <Clock3 className="h-[18px] w-[18px]" />
                      </span>
                      <span>
                        <span className="block text-label font-semibold text-foreground">{formatSpent(time.data?.data?.totalSeconds, t)}</span>
                        <span className="block text-caption text-muted-foreground">{t("tasks.time")}</span>
                      </span>
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2 max-sm:hidden xl:grid-cols-4">
                {fact(
                  t("tasks.assignTo"),
                  <Assignees listId={listId} people={entity.assignedTo || []} canEdit={canEdit} onChange={(assignedTo) => save({ assignedTo })} />,
                  "col-span-2",
                )}
                {(["startDate", "dueDate"] as const).map((key) => (
                  <Fragment key={key}>
                    {fact(
                      t(`tasks.${key}`),
                      <input
                        type="date"
                        value={toDay(entity[key])}
                        min={(key === "dueDate" && toDay(entity.startDate)) || limits?.min || undefined}
                        max={limits?.max || undefined}
                        disabled={!canDates}
                        onChange={(event) => saveDate(key, event.target.value)}
                        aria-label={t(`tasks.${key}`)}
                        className={cn(
                          "w-full bg-transparent text-sm font-semibold text-slate-800 outline-none",
                          key === "dueDate" && isOverdue(entity) && "text-red-600",
                        )}
                      />,
                    )}
                  </Fragment>
                ))}
                {fact(
                  t("tasks.progress"),
                  total ? (
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <div className="h-full rounded-full bg-brand animate-bar ltr:origin-left rtl:origin-right" style={{ width: `${(done / total) * 100}%` }} />
                      </div>
                      <span className="text-sm font-semibold text-slate-800">{`${done}/${total}`}</span>
                    </div>
                  ) : (
                    <span className="text-sm text-slate-400">—</span>
                  ),
                  "xl:col-span-2",
                )}
                {fact(
                  t("tasks.time"),
                  <button type="button" onClick={() => setTab("time")} className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 hover:text-primary">
                    <Clock3 className="h-4 w-4 text-primary" />
                    {formatSpent(time.data?.data?.totalSeconds, t)}
                  </button>,
                  "xl:col-span-2",
                )}
              </div>

              <p className="mt-2 text-xs text-slate-400 max-sm:px-1 max-sm:pt-1">
                {t("tasks.createdBy")} {entity.createdBy?.fullName || "—"} · {formatDate(entity.createdAt, "—")}
              </p>
            </div>

            <div role="tablist" className="sticky top-0 z-10 flex gap-1 border-b border-slate-100 bg-white px-3 sm:px-5 max-sm:static max-sm:mx-3 max-sm:rounded-full max-sm:border-0 max-sm:p-1">
              {tabs.map(({ key, label, count }) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={cn(
                    "-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 px-2 py-2.5 text-sm font-semibold max-sm:m-0 max-sm:text-[13px] max-sm:gap-1 max-sm:flex-1 max-sm:justify-center max-sm:rounded-full max-sm:border-0 max-sm:px-1 max-sm:py-2",
                    tab === key ? "border-primary text-primary max-sm:bg-primary max-sm:text-white" : "border-transparent text-slate-500 hover:text-slate-800",
                  )}
                >
                  {label}
                  {count > 0 && (
                    <span className={cn("rounded-full px-1.5 text-caption", tab === key ? "bg-blue-50" : "bg-slate-100")}>{count}</span>
                  )}
                </button>
              ))}
            </div>

            {/* Hidden, not removed, so a half written comment is not lost when switching */}
            <div className={cn("[&>section:first-child]:border-t-0 max-sm:mx-3 max-sm:mt-2 max-sm:overflow-hidden max-sm:rounded-[22px] max-sm:bg-white", tab !== "details" && "hidden")}>
              <Section icon={AlignLeft} title={t("tasks.description")}>
                <textarea
                  value={description}
                  readOnly={!canEdit}
                  onChange={(event) => setDescription(event.target.value)}
                  onBlur={() => canEdit && description !== (entity.description || "") && save({ description })}
                  placeholder={canEdit ? t("tasks.descriptionPlaceholder") : "—"}
                  rows={3}
                  className={cn(inputClass, "resize-y")}
                />
              </Section>
            {!subTaskId && (
              <Section
                icon={ListTodo}
                title={t("tasks.subtasks")}
                aside={subTasks.length ? `${subTasks.filter((s) => s.status === "done").length}/${subTasks.length}` : null}
              >
                {subTasks.map((sub) => (
                  <button
                    key={sub._id}
                    type="button"
                    onClick={() => props.onOpenSubTask(sub._id)}
                    className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-start hover:bg-slate-50"
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                        sub.status === "done" ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300",
                      )}
                    >
                      {sub.status === "done" && <Check className="h-3 w-3" />}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{sub.title}</span>
                    <People people={sub.assignedTo} />
                  </button>
                ))}
                {permissions.canCreateTask && (
                  <button
                    type="button"
                    onClick={() => props.onAddSubTask(taskQuery.currentData.data)}
                    className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-primary"
                  >
                    <Plus className="h-4 w-4" />
                    {t("tasks.addSubtask")}
                  </button>
                )}
              </Section>
            )}

            <ChecklistSection items={entity.checklist} listId={listId} taskId={taskId} subTaskId={subTaskId || undefined} canEdit={canEdit} run={run} />
            </div>

            {!subTaskId && (
              <div className={cn("px-4 py-4 sm:px-6 max-sm:mx-3 max-sm:mt-2 max-sm:rounded-[22px] max-sm:bg-white", tab !== "files" && "hidden")}>
                <AttachmentSection
                  listId={listId}
                  taskId={taskId}
                  attachments={entity.attachments || []}
                  canUpload={canEdit}
                  canDelete={permissions.canDeleteTask}
                  refetch={() => {
                    query.refetch();
                    props.onChanged();
                  }}
                />
              </div>
            )}

            <div className={cn("[&>section]:border-t-0 max-sm:mx-3 max-sm:mt-2 max-sm:overflow-hidden max-sm:rounded-[22px] max-sm:bg-white", tab !== "time" && "hidden")}>
              <TimeSection taskId={taskId} subTaskId={subTaskId || undefined} canEdit={canWork} run={run} noTimeReason={subTaskId ? undefined : entity.noTimeReason} />
            </div>

            <div className={cn("[&>section]:border-t-0 max-sm:mx-3 max-sm:mt-2 max-sm:overflow-hidden max-sm:rounded-[22px] max-sm:bg-white", tab !== "comments" && "hidden")}>
              <ActivitySection
                listId={listId}
                taskId={taskId}
                subTaskId={subTaskId || undefined}
                people={entity.assignedTo || []}
                version={entity.updatedAt}
                readOnly={Boolean(lock)}
                run={run}
              />
            </div>
          </div>
        )}

        {phone && entity && canWork && entity.status !== "done" && entity.status !== "cancelled" && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex gap-2">
            <PhoneTimerButton entityId={subTaskId || taskId} />
            <button
              type="button"
              onClick={() => save({ status: "done" })}
              className="pointer-events-auto flex h-[52px] min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-primary text-body font-semibold text-white shadow-pill transition active:scale-[0.98]"
            >
              <Check className="h-5 w-5" />
              {t("tasks.phone.markDone")}
            </button>
          </div>
        )}
      </aside>
    </div>,
    document.body,
  );
};

export default TaskPanel;
