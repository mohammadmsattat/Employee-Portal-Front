import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  CalendarDays,
  Inbox,
  LayoutDashboard,
  List,
  ListTodo,
  Menu,
  Plus,
  Search,
} from "@/components/icons";

import { useTopbar } from "@/hooks/Topbar/useTopbar";
import FolderSidebar from "@/components/Tasks/FolderSidebar";
import FolderSidebarMobile from "@/components/Tasks/mobile/FolderSidebar.mobile";
import ListView from "@/components/Tasks/views/ListView";
import BoardView from "@/components/Tasks/views/BoardView";
import TimelineView from "@/components/Tasks/views/TimelineView";

import {
  useGetAllTasksQuery,
  useGetMyBoardQuery,
  useGetTaskByIdQuery,
} from "@/rtk/Tasks/tasksApi";
import { useGetSubTaskByIdQuery } from "@/rtk/Tasks/subTasksApi";
import { useGetWorkspaceTreeQuery } from "@/rtk/Tasks/workspaceApi";

import AddTaskModal from "@/components/Tasks/CreateModels/AddTaskModal";
import AddSubTaskModal from "@/components/Tasks/CreateModels/AddSubTaskModal";
import TaskDetailsModal from "@/components/Tasks/DetailsModels/TaskDetailsModal";
import TaskChecklistModal from "@/components/Tasks/DetailsModels/TaskChecklistModal";
import GlobalTaskTimer from "@/components/Tasks/GlobalTaskTimer";
import DeleteConfirmModal from "@/components/DeleteConfirmModal";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import { useTaskActions } from "@/hooks/Tasks/useTaskActions";
import { useTaskListSelection } from "@/hooks/Tasks/useTaskListSelection";
import { TasksSidebarModals, useTasksSidebarModals } from "@/components/Tasks/TasksSidebarModals";
import {
  SidebarSkeleton,
  SidebarSkeletonMobile,
  TableSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/Tasks/TasksPageStates";
import { hasPermission, resolveEffectiveListRole } from "@/lib/permissions";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";

const VIEWS = [
  { key: "list", icon: List },
  { key: "cards", icon: ListTodo },
  { key: "timeline", icon: CalendarDays },
] as const;

type View = (typeof VIEWS)[number]["key"];

const permsForRole = (role?: string) => ({
  canCreateTask: hasPermission(role, "create:task"),
  canUpdateTask: hasPermission(role, "update:task"),
  canDeleteTask: hasPermission(role, "delete:task"),
  canManageMembers: hasPermission(role, "manage:members"),
  canUpdateDates: ["manager", "owner"].includes(role || ""),
});

const readView = (): View => {
  try {
    const saved = localStorage.getItem("tasksView");
    return VIEWS.some((v) => v.key === saved) ? (saved as View) : "list";
  } catch {
    return "list";
  }
};

const TasksPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation();
  const { user } = useTopbar();
  const isDesktop = useMediaQuery("(min-width: 1025px)");

  const workspaceId = searchParams.get("workspaceId");
  const folderId = searchParams.get("folderId");
  const listId = searchParams.get("listId");
  const taskId = searchParams.get("taskId");
  const subTaskId = searchParams.get("subTaskId");
  const type = searchParams.get("type");
  const mode = searchParams.get("mode");

  const [view, setView] = useState<View>(readView);
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("");
  const [person, setPerson] = useState("");
  const [showCancelled, setShowCancelled] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [addTo, setAddTo] = useState<any>(null);
  const [subTaskParent, setSubTaskParent] = useState<any>(null);
  const [editTask, setEditTask] = useState<any>(null);
  const [detailsTask, setDetailsTask] = useState<any>(null);
  const [checklistTask, setChecklistTask] = useState<any>(null);
  const [deleting, setDeleting] = useState<any>(null);
  const [pickingList, setPickingList] = useState(false);

  const {
    data: workspaceTree,
    isLoading: wsLoading,
    error: wsError,
    refetch: refetchTree,
  } = useGetWorkspaceTreeQuery(undefined, {
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });
  const sidebar = useTasksSidebarModals(refetchTree);
  const { selectedList, selectedContext, selectList, clearList } = useTaskListSelection(
    workspaceTree,
    { workspaceId, folderId, listId, type },
    () => setPerson(""),
  );

  // Nothing picked in the sidebar means "My tasks"
  const mine = !selectedList;
  const archived = showArchived ? ("all" as const) : undefined;
  const live = { refetchOnFocus: true, refetchOnReconnect: true, refetchOnMountOrArgChange: true };

  const listQuery = useGetAllTasksQuery(
    { listId: selectedList?._id || "", archived },
    { ...live, skip: mine },
  );
  const mineQuery = useGetMyBoardQuery({ archived }, { ...live, skip: !mine });
  const query = mine ? mineQuery : listQuery;
  const tasks: any[] = query.currentData?.data || [];

  const allLists = useMemo(() => {
    const tree: any[] = Array.isArray(workspaceTree)
      ? workspaceTree
      : (workspaceTree as any)?.data || [];

    return tree.flatMap((workspace) =>
      (workspace.folders || []).flatMap((folder) =>
        (folder.lists || []).map((list) => ({
          ...list,
          folder,
          workspace,
          folderName: folder.name,
          role: resolveEffectiveListRole({
            workspaceRole: workspace.role || workspace.workspaceRole,
            folderRole: folder.role || folder.folderRole,
            listRole: list.role || list.listRole,
          }),
        })),
      ),
    );
  }, [workspaceTree]);

  const selectedRole = selectedContext?.listRole || selectedList?.listRole || "viewer";

  /* Where a task lives, and what the user may do there. */
  const contextOf = (task: any) => {
    const own = task?.context;
    if (own) {
      const found = allLists.find((list) => list._id === own.listId);
      return {
        listId: own.listId as string,
        list: { _id: own.listId, name: own.listName },
        workspace: found?.workspace || { _id: own.workspaceId, name: own.workspaceName },
        folderName: own.folderName as string,
        role: own.role as string,
      };
    }

    return {
      listId: selectedList?._id as string | undefined,
      list: selectedContext?.list || selectedList || null,
      workspace: selectedContext?.workspace || null,
      folderName: selectedContext?.folder?.name || null,
      role: selectedRole as string,
    };
  };

  const actions = useTaskActions((task) => contextOf(task).listId, query.refetch);

  /* The task, or the task that owns the subtask, behind an open window. */
  const parentOf = (entity: any) => {
    const target = entity?.data || entity;
    if (!target?._id) return null;
    const parentId = typeof target.task === "object" ? target.task?._id : target.task;
    return (
      tasks.find(
        (task) =>
          task._id === (parentId || target._id) ||
          task.subTasks?.some((sub) => sub._id === target._id),
      ) || null
    );
  };

  const visible = tasks.filter(
    (task) =>
      (showCancelled || task.status !== "cancelled") &&
      (!priority || task.priority === priority) &&
      (!person || task.assignedTo?.some((p) => p._id === person)) &&
      (!search || task.title?.toLowerCase().includes(search.trim().toLowerCase())),
  );

  const people = useMemo(() => {
    const byId = new Map<string, any>();
    tasks.forEach((task) => task.assignedTo?.forEach((p) => byId.set(p._id, p)));
    return [...byId.values()];
  }, [tasks]);

  // Open windows must show the latest copy after a change
  useEffect(() => {
    const refresh = (current: any) => {
      const target = current?.data || current;
      if (!target?._id) return current;
      const all = tasks.flatMap((task) => [task, ...(task.subTasks || [])]);
      const fresh = all.find((item) => item._id === target._id);
      if (!fresh || fresh.updatedAt === target.updatedAt) return current;
      return current.data ? { ...current, data: fresh } : fresh;
    };

    setEditTask((current) => (current ? refresh(current) : current));
    setDetailsTask((current) => (current ? refresh(current) : current));
  }, [query.currentData]);

  // Links (for example from a notification) open the task
  const { data: linkedTask } = useGetTaskByIdQuery(
    { listId: listId || "", id: taskId || "" },
    { skip: !taskId || !listId },
  );
  const { data: linkedSubTask } = useGetSubTaskByIdQuery(
    { taskId: taskId || "", subTaskId: subTaskId || "" },
    { skip: !subTaskId || !taskId },
  );

  useEffect(() => {
    const entity = subTaskId
      ? linkedSubTask?.data && { type: "subtask", data: linkedSubTask.data }
      : linkedTask?.data;
    if (!entity) return;

    if (mode === "edit") setEditTask(entity);
    else if (mode === "checklist") setChecklistTask(entity);
    else setDetailsTask(entity);
  }, [linkedTask, linkedSubTask, subTaskId, mode]);

  const changeView = (next: View) => {
    setView(next);
    try {
      localStorage.setItem("tasksView", next);
    } catch {
      /* the choice is only a convenience */
    }
  };

  // Closing a window opened from a link must not open it again after a refresh
  const dropLink = () => {
    if (!taskId) return;
    const next = new URLSearchParams(searchParams);
    ["taskId", "subTaskId", "mode"].forEach((key) => next.delete(key));
    if (next.get("type") && next.get("type") !== "list") next.set("type", "list");
    setSearchParams(next, { replace: true });
  };

  const showMine = () => {
    setSearchParams({});
    clearList();
    setPerson("");
    setSidebarOpen(false);
  };

  const handleSelectList = (list, workspace, folder) => {
    selectList(list, workspace, folder);
    setSidebarOpen(false);
  };

  const creatable = allLists.filter((list) => hasPermission(list.role, "create:task"));
  const canAdd = mine ? creatable.length > 0 : hasPermission(selectedRole, "create:task");

  const addTask = () => {
    if (mine) return setPickingList(true);
    setSubTaskParent(null);
    setAddTo({ listId: selectedList._id, workspaceId: selectedContext?.workspace?._id });
  };

  const viewProps = {
    tasks: visible,
    highlightedTaskId: taskId,
    showPlace: mine,
    permsFor: (task) => permsForRole(contextOf(task).role),
    onOpen: setDetailsTask,
    onEdit: setEditTask,
    onChecklist: setChecklistTask,
    onAddSubTask: (task) => {
      const context = contextOf(task);
      setSubTaskParent(task);
      setAddTo({ listId: context.listId, workspaceId: context.workspace?._id });
    },
    onOpenSubTask: (sub) => setDetailsTask({ type: "subtask", data: sub }),
    onEditSubTask: (sub, task) => setEditTask({ type: "subtask", data: sub, parentTaskId: task._id }),
    onDeleteSubTask: (sub, task) => setDeleting({ title: sub.title, taskId: task._id, subTaskId: sub._id }),
    onStatus: actions.changeStatus,
    onPriority: actions.changePriority,
    onArchive: actions.archive,
    onUnarchive: actions.unarchive,
    onDelete: (task) => setDeleting({ title: task.title, task }),
  };

  const confirmDelete = async () => {
    const target = deleting;
    setDeleting(null);
    if (target.subTaskId) await actions.removeSubTask(target.taskId, target.subTaskId);
    else await actions.remove(target.task);
  };

  const detailsContext = contextOf(parentOf(detailsTask));
  const editContext = contextOf(parentOf(editTask));
  const checklistContext = contextOf(parentOf(checklistTask));
  const checklistEntity = checklistTask?.data || checklistTask;
  const checklistIsSub = checklistTask?.type === "subtask" || Boolean(checklistEntity?.task);

  const sidebarContent = (Sidebar: any, extra = {}) => (
    <div className="space-y-3">
      <button
        type="button"
        onClick={showMine}
        className={cn(
          "flex w-full items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold",
          mine ? "border-primary bg-primary text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
        )}
      >
        <Inbox className="h-4 w-4" />
        {t("tasks.myTasks")}
      </button>

      {wsLoading && !workspaceTree ? (
        isDesktop ? <SidebarSkeleton /> : <SidebarSkeletonMobile />
      ) : wsError ? (
        <ErrorState text={t("tasks.loadFailed")} onRetry={refetchTree} />
      ) : workspaceTree ? (
        <Sidebar
          onSelectList={handleSelectList}
          workspaceTree={workspaceTree}
          refetchTree={refetchTree}
          {...extra}
          {...sidebar.openers}
        />
      ) : null}
    </div>
  );

  const control = "h-10 rounded-full border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-primary focus:outline-none";
  const chip = (active: boolean) =>
    cn(control, "font-medium", active && "border-primary bg-blue-50 text-primary");

  return (
    <>
      <div className="flex w-full min-w-0 gap-4 py-3 sm:py-6">
        {isDesktop && <aside className="w-[260px] min-w-0 shrink-0">{sidebarContent(FolderSidebar)}</aside>}

        {!isDesktop && (
          <>
            {sidebarOpen && <div className="fixed inset-0 z-40 bg-black/50" onClick={() => setSidebarOpen(false)} />}
            <div
              className={cn(
                "fixed top-0 z-50 h-full w-[85%] max-w-sm overflow-y-auto bg-white p-3 shadow-2xl transition-transform duration-300 ltr:left-0 rtl:right-0",
                sidebarOpen ? "translate-x-0" : "ltr:-translate-x-full rtl:translate-x-full",
              )}
            >
              {sidebarContent(FolderSidebarMobile, { onClose: () => setSidebarOpen(false) })}
            </div>
          </>
        )}

        <section className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {!isDesktop && (
              <button type="button" onClick={() => setSidebarOpen(true)} aria-label={t("tasks.lists")} className={control}>
                <Menu className="h-5 w-5" />
              </button>
            )}
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-xl font-bold text-slate-900 sm:text-2xl">
                {mine ? t("tasks.myTasks") : selectedList.name}
              </h1>
              {!mine && (
                <p className="truncate text-xs text-slate-400">{selectedContext?.folder?.name}</p>
              )}
            </div>

            {user?.isWorkspaceOwner && (
              <Link to="/tasks/dashboard" className={cn(control, "inline-flex items-center gap-2")}>
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">{t("navigation.tasksDashboard")}</span>
              </Link>
            )}

            {canAdd && (
              <Popover open={pickingList} onOpenChange={(open) => !open && setPickingList(false)}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    onClick={addTask}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-white hover:opacity-90"
                  >
                    <Plus className="h-4 w-4" />
                    {t("tasks.newTask")}
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="max-h-72 w-64 overflow-y-auto rounded-2xl p-1.5">
                  <p className="px-3 py-2 text-xs font-semibold text-slate-400">{t("tasks.selectList")}</p>
                  {creatable.map((list) => (
                    <button
                      key={list._id}
                      type="button"
                      onClick={() => {
                        setPickingList(false);
                        setSubTaskParent(null);
                        setAddTo({ listId: list._id, workspaceId: list.workspace._id });
                      }}
                      className="block w-full rounded-xl px-3 py-2 text-start hover:bg-slate-100"
                    >
                      <span className="block truncate text-sm text-slate-800">{list.name}</span>
                      <span className="block truncate text-xs text-slate-400">{list.folderName}</span>
                    </button>
                  ))}
                </PopoverContent>
              </Popover>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-full border border-slate-200 bg-white p-1">
              {VIEWS.map(({ key, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => changeView(key)}
                  aria-pressed={view === key}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold",
                    view === key ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-50",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {t(`tasks.views.${key}`)}
                </button>
              ))}
            </div>

            <label className="relative min-w-[160px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute top-3 h-4 w-4 text-slate-400 ltr:left-3 rtl:right-3" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("tasks.search")}
                className={cn(control, "w-full ps-9")}
              />
            </label>

            <select value={priority} onChange={(e) => setPriority(e.target.value)} className={control}>
              <option value="">{t("tasks.allPriorities")}</option>
              {["low", "medium", "high", "urgent"].map((key) => (
                <option key={key} value={key}>
                  {t(`tasks.priorities.${key}`)}
                </option>
              ))}
            </select>

            {!mine && (
              <select value={person} onChange={(e) => setPerson(e.target.value)} className={control}>
                <option value="">{t("tasks.allPeople")}</option>
                {people.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            )}

            <button type="button" aria-pressed={showCancelled} onClick={() => setShowCancelled((v) => !v)} className={chip(showCancelled)}>
              {t("tasks.showCancelled")}
            </button>
            <button type="button" aria-pressed={showArchived} onClick={() => setShowArchived((v) => !v)} className={chip(showArchived)}>
              {t("tasks.showArchived")}
            </button>
          </div>

          {query.isError ? (
            <ErrorState text={t("tasks.loadFailed")} onRetry={query.refetch} />
          ) : !query.currentData ? (
            <TableSkeleton />
          ) : !visible.length ? (
            <EmptyState text={t("tasks.noTasks")} />
          ) : view === "cards" ? (
            <BoardView {...viewProps} showCancelled={showCancelled} />
          ) : view === "timeline" ? (
            <TimelineView {...viewProps} />
          ) : (
            <ListView {...viewProps} />
          )}
        </section>
      </div>

      {addTo &&
        (subTaskParent ? (
          <AddSubTaskModal
            isOpen
            onClose={() => setAddTo(null)}
            taskId={subTaskParent._id}
            listId={addTo.listId}
            workspaceId={addTo.workspaceId}
            refetchTasks={query.refetch}
          />
        ) : (
          <AddTaskModal
            isOpen
            onClose={() => setAddTo(null)}
            listId={addTo.listId}
            allLists={allLists}
            workspaceId={addTo.workspaceId}
          />
        ))}

      <TaskDetailsModal
        entity={detailsTask?.data || detailsTask}
        entityType={detailsTask?.type === "subtask" || Boolean((detailsTask?.data || detailsTask)?.task) ? "subtask" : "task"}
        mode="view"
        isOpen={Boolean(detailsTask)}
        onClose={() => {
          setDetailsTask(null);
          dropLink();
        }}
        workspace={detailsContext.workspace}
        folderName={detailsContext.folderName}
        listName={detailsContext.list}
        permissions={permsForRole(detailsContext.role)}
        refetchTasks={query.refetch}
      />
      <TaskDetailsModal
        entity={editTask?.data || editTask}
        entityType={editTask?.type === "subtask" ? "subtask" : "task"}
        mode="edit"
        isOpen={Boolean(editTask)}
        onClose={() => {
          setEditTask(null);
          dropLink();
        }}
        workspace={editContext.workspace}
        folderName={editContext.folderName}
        listName={editContext.list}
        permissions={permsForRole(editContext.role)}
        refetchTasks={query.refetch}
      />

      <TaskChecklistModal
        isOpen={Boolean(checklistEntity?._id)}
        onClose={() => {
          setChecklistTask(null);
          dropLink();
        }}
        entityType={checklistIsSub ? "subtask" : "task"}
        entityId={checklistEntity?._id ?? null}
        parentTaskId={checklistIsSub ? parentOf(checklistTask)?._id || taskId || null : null}
        listId={checklistContext.listId ?? listId ?? null}
        canEdit={permsForRole(checklistContext.role).canUpdateTask}
      />

      <DeleteConfirmModal
        isOpen={Boolean(deleting)}
        title={t("tasks.delete")}
        description={t("tasks.deleteConfirm", { name: deleting?.title })}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />

      <TasksSidebarModals
        modals={sidebar}
        workspaceId={selectedContext?.workspace?._id}
        refetchTree={refetchTree}
      />

      <GlobalTaskTimer tasksMap={Object.fromEntries(tasks.map((task) => [task._id, task.title]))} />
    </>
  );
};

export default TasksPage;
