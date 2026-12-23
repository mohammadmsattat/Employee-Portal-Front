// The tasks of one project stage: the same list, cards, task window and rules as the Tasks page.
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Lock, Plus, Search } from "@/components/icons";
import { useGetAllTasksQuery } from "@/rtk/Tasks/tasksApi";
import { useTaskActions } from "@/hooks/Tasks/useTaskActions";
import { hasPermission, resolveEffectiveListRole } from "@/lib/permissions";
import ListView from "@/components/Tasks/views/ListView";
import BoardView from "@/components/Tasks/views/BoardView";
import { TableSkeleton, ErrorState } from "@/components/Tasks/TasksPageStates";
import AddTaskModal from "@/components/Tasks/CreateModels/AddTaskModal";
import AddSubTaskModal from "@/components/Tasks/CreateModels/AddSubTaskModal";
import TaskPanel from "@/components/Tasks/panel/TaskPanel";
import DeleteConfirmModal from "@/components/DeleteConfirmModal";
import { cn } from "@/lib/utils";

type Context = { workspace: any; folder: any; list: any };

const id = (value: any): string => (typeof value === "string" ? value : String(value?._id || value?.id || ""));

const StageTasks = ({
  context,
  locked,
  planning = false,
  refreshVersion = 0,
  onTasksChanged,
  addRequested = false,
  onAddOpened,
  stageName,
}: {
  context: Context;
  locked: boolean;
  planning?: boolean;
  refreshVersion?: number;
  onTasksChanged?: () => void;
  addRequested?: boolean;
  onAddOpened?: () => void;
  stageName?: string;
}) => {
  const { t } = useTranslation();
  const { workspace, folder, list } = context;
  const listId = id(list);

  const role = resolveEffectiveListRole({
    workspaceRole: workspace.role || workspace.workspaceRole,
    folderRole: folder.role || folder.folderRole,
    listRole: list.role || list.listRole,
  });
  const perms = {
    canCreateTask: !locked && hasPermission(role, "create:task"),
    canUpdateTask: !locked && hasPermission(role, "update:task"),
    canDeleteTask: !locked && hasPermission(role, "delete:task"),
    canManageMembers: !locked && hasPermission(role, "manage:members"),
    canUpdateDates: !locked && ["owner", "manager"].includes(role),
    canWork: !planning,
  };

  const [view, setView] = useState<"list" | "cards">("list");
  const [search, setSearch] = useState("");
  // Cancelled tasks still count when a stage is completed, so they stay visible here
  const [showCancelled, setShowCancelled] = useState(true);
  const [adding, setAdding] = useState(false);
  const [subTaskParent, setSubTaskParent] = useState<any>(null);
  const [panel, setPanel] = useState<{ taskId: string; subTaskId?: string } | null>(null);
  const [deleting, setDeleting] = useState<any>(null);

  const query = useGetAllTasksQuery(
    { listId, archived: undefined },
    { refetchOnFocus: true, refetchOnReconnect: true, refetchOnMountOrArgChange: true },
  );
  const tasks: any[] = query.currentData?.data || [];
  const actions = useTaskActions(() => listId, query.refetch);

  useEffect(() => {
    if (!addRequested) return;
    if (perms.canCreateTask) {
      setSubTaskParent(null);
      setAdding(true);
    }
    onAddOpened?.();
  }, [addRequested]);

  // The stage buttons above re-check the tasks whenever they change
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    onTasksChanged?.();
  }, [query.currentData]);

  const lastRefresh = useRef(refreshVersion);
  useEffect(() => {
    if (lastRefresh.current !== refreshVersion) {
      lastRefresh.current = refreshVersion;
      void query.refetch();
    }
  }, [refreshVersion]);

  const visible = useMemo(
    () =>
      tasks.filter(
        (task) =>
          (showCancelled || task.status !== "cancelled") &&
          (!search || task.title?.toLowerCase().includes(search.trim().toLowerCase())),
      ),
    [tasks, showCancelled, search],
  );

  const place = [folder.name, list.name].filter(Boolean).join(" · ");

  const viewProps = {
    tasks: visible,
    highlightedTaskId: panel?.taskId,
    showPlace: false,
    permsFor: () => perms,
    onOpen: (task: any) => setPanel({ taskId: task._id }),
    onAddSubTask: (task: any) => {
      setSubTaskParent(task);
      setAdding(true);
    },
    onOpenSubTask: (sub: any, task: any) => setPanel({ taskId: task._id, subTaskId: sub._id }),
    onDeleteSubTask: (sub: any, task: any) => setDeleting({ title: sub.title, task, subTaskId: sub._id }),
    onStatus: actions.changeStatus,
    onPriority: actions.changePriority,
    onArchive: actions.archive,
    onUnarchive: actions.unarchive,
    onDelete: (task: any) => setDeleting({ title: task.title, task }),
  };

  const confirmDelete = async () => {
    const target = deleting;
    setDeleting(null);
    if (target.subTaskId) await actions.removeSubTask(target.task._id, target.subTaskId);
    else await actions.remove(target.task);
    if (panel?.taskId === target.task._id) {
      if (target.subTaskId) setPanel({ ...panel, subTaskId: undefined });
      else setPanel(null);
    }
  };

  const chip = (active: boolean) =>
    cn(
      "h-9 rounded-full px-4 text-label font-semibold transition",
      active ? "bg-primary text-white" : "bg-white text-slate-600 hover:bg-slate-100",
    );

  return (
    <section className="min-w-0 border-t border-slate-200/70 pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="me-auto text-section font-semibold text-foreground">
          {t("projectDetails.tabs.execution")}
          {stageName && <bdi className="ms-1.5">· {stageName}</bdi>}
          <span className="ms-2 text-body font-medium text-slate-400" dir="ltr">
            {visible.length}
          </span>
        </h3>

        {/* Search and views only make sense when there is something to look through */}
        {tasks.length > 0 && (
          <>
        <label className="relative min-w-[140px] flex-1 sm:max-w-[220px] sm:flex-none">
          <Search className="pointer-events-none absolute top-2.5 h-4 w-4 text-slate-400 ltr:left-3 rtl:right-3" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("tasks.search")}
            className="h-9 w-full rounded-full bg-white ps-9 pe-3 text-label text-slate-700 focus:border-primary focus:outline-none"
          />
        </label>

        <button type="button" aria-pressed={showCancelled} onClick={() => setShowCancelled((v) => !v)} className={cn("h-9 rounded-full bg-white px-4 text-label font-semibold transition", showCancelled ? "text-foreground ring-2 ring-foreground" : "text-slate-500 hover:bg-slate-100")}>
          {t("tasks.showCancelled")}
        </button>

        <div className="flex gap-1 rounded-full bg-white p-1">
          {(["list", "cards"] as const).map((key) => (
            <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)} className={chip(view === key) + " !h-7 !px-3"}>
              {t(`tasks.views.${key}`)}
            </button>
          ))}
        </div>
          </>
        )}

        {perms.canCreateTask && (
          <button
            type="button"
            onClick={() => {
              setSubTaskParent(null);
              setAdding(true);
            }}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-primary px-4 text-label font-semibold text-white hover:bg-portal-hover shadow-pill"
          >
            <Plus className="h-4 w-4" />
            {t("tasks.newTask")}
          </button>
        )}
      </div>

      {locked && (
        <p className="mt-3 flex items-center gap-2 text-label text-slate-500">
          <Lock className="h-4 w-4 shrink-0" />
          {t("projectDetails.stageTasksLocked")}
        </p>
      )}

      {planning && !locked && (
        <p className="mt-3 flex items-center gap-2 text-label text-slate-500">
          <Lock className="h-4 w-4 shrink-0" />
          {t("projectDetails.stageTasksPlanning")}
        </p>
      )}

      <div className="mt-4">
        {query.isError ? (
          <ErrorState text={t("tasks.loadFailed")} onRetry={query.refetch} />
        ) : !query.currentData ? (
          <TableSkeleton />
        ) : !visible.length ? (
          <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-3 text-center text-label text-slate-400">
            {t("tasks.noTasks")}
          </p>
        ) : view === "cards" ? (
          <BoardView {...viewProps} showCancelled={showCancelled} />
        ) : (
          <ListView {...viewProps} />
        )}
      </div>

      {adding &&
        (subTaskParent ? (
          <AddSubTaskModal
            isOpen
            onClose={() => setAdding(false)}
            taskId={subTaskParent._id}
            listId={listId}
            workspaceId={id(workspace)}
            refetchTasks={query.refetch}
          />
        ) : (
          <AddTaskModal isOpen onClose={() => setAdding(false)} listId={listId} allLists={[{ ...list, folder, workspace }]} workspaceId={id(workspace)} />
        ))}

      {panel && (
        <TaskPanel
          taskId={panel.taskId}
          subTaskId={panel.subTaskId}
          listId={listId}
          place={place}
          permissions={perms}
          onClose={() => setPanel(null)}
          onOpenSubTask={(sub) => setPanel({ ...panel, subTaskId: sub })}
          onBackToTask={() => setPanel({ ...panel, subTaskId: undefined })}
          onAddSubTask={(task) => {
            setSubTaskParent(task);
            setAdding(true);
          }}
          onDelete={(entity) =>
            setDeleting(
              panel.subTaskId
                ? { title: entity.title, task: { _id: panel.taskId }, subTaskId: panel.subTaskId }
                : { title: entity.title, task: tasks.find((x) => x._id === panel.taskId) || entity },
            )
          }
          onChanged={query.refetch}
        />
      )}

      <DeleteConfirmModal
        isOpen={Boolean(deleting)}
        title={t("tasks.delete")}
        description={t("tasks.deleteConfirm", { name: deleting?.title })}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </section>
  );
};

export default StageTasks;
