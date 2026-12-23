import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  CalendarDays,
  List,
  ListTodo,
  Menu,
  Plus,
  Search,
  X,
} from "@/components/icons";

import { usePageHeader } from "@/hooks/usePageHeader";
import { useTopbar } from "@/hooks/Topbar/useTopbar";
import { FilterButton, FilterSheet } from "@/components/requests/Filters";
import WorkspaceTree from "@/components/Tasks/WorkspaceTree";
import ListView from "@/components/Tasks/views/ListView";
import BoardView from "@/components/Tasks/views/BoardView";
import TimelineView from "@/components/Tasks/views/TimelineView";
import Overview from "@/components/Tasks/views/Overview";

import {
  useGetAllTasksQuery,
  useGetMyBoardQuery,
  useGetOverviewQuery,
} from "@/rtk/Tasks/tasksApi";
import { useGetWorkspaceTreeQuery } from "@/rtk/Tasks/workspaceApi";

import AddTaskModal from "@/components/Tasks/CreateModels/AddTaskModal";
import AddSubTaskModal from "@/components/Tasks/CreateModels/AddSubTaskModal";
import TaskPanel from "@/components/Tasks/panel/TaskPanel";
import ProjectLockNote from "@/components/Tasks/ProjectLockNote";
import GlobalTaskTimer from "@/components/Tasks/GlobalTaskTimer";
import DeleteConfirmModal from "@/components/DeleteConfirmModal";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import { useTaskActions } from "@/hooks/Tasks/useTaskActions";
import { useTaskListSelection } from "@/hooks/Tasks/useTaskListSelection";
import { TasksSidebarModals, useTasksSidebarModals } from "@/components/Tasks/TasksSidebarModals";
import {
  TableSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/Tasks/TasksPageStates";
import { hasPermission, resolveEffectiveListRole } from "@/lib/permissions";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useIsPhone } from "@/components/home/HomeCard";
import { isClosed, isDueToday, isOverdue } from "@/components/Tasks/views/taskMeta";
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

// A cancelled or closed project can only be read
const readOnlyPerms = {
  canCreateTask: false,
  canUpdateTask: false,
  canDeleteTask: false,
  canManageMembers: false,
  canUpdateDates: false,
  canWork: false,
};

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
  // Statistics of a workspace or folder, kept in the address so Back works
  const overview = searchParams.get("overview") as "workspace" | "folder" | null;
  const overviewId = searchParams.get("overviewId");

  const [view, setView] = useState<View>(readView);
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("");
  const [person, setPerson] = useState("");
  const [showCancelled, setShowCancelled] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [filterSheet, setFilterSheet] = useState(false);
  const phone = useIsPhone();
  const [quick, setQuick] = useState<"" | "overdue" | "today" | "open">("");

  const [addTo, setAddTo] = useState<any>(null);
  const [subTaskParent, setSubTaskParent] = useState<any>(null);
  const [panel, setPanel] = useState<{ taskId: string; subTaskId?: string; listId: string } | null>(null);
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
  const mine = !selectedList && !overview;
  usePageHeader(overview ? t("tasks.overview.title") : mine ? t("tasks.myTasks") : selectedList?.name, !mine && !overview ? selectedContext?.folder?.name : undefined);
  const archived = showArchived ? ("all" as const) : undefined;
  const live = { refetchOnFocus: true, refetchOnReconnect: true, refetchOnMountOrArgChange: true };

  const listQuery = useGetAllTasksQuery(
    { listId: selectedList?._id || "", archived },
    { ...live, skip: !selectedList || !!overview },
  );
  const mineQuery = useGetMyBoardQuery({ archived }, { ...live, skip: !mine });
  const overviewQuery = useGetOverviewQuery({ scope: overview, id: overviewId }, { ...live, skip: !overview });
  const query = overview ? overviewQuery : mine ? mineQuery : listQuery;
  const tasks: any[] = (overview ? query.currentData?.data?.tasks : query.currentData?.data) || [];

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
  const lockOfList = (id?: string) => allLists.find((list) => list._id === id)?.folder?.lock || null;
  const selectedLock = mine ? null : lockOfList(selectedList?._id);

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

  const base = tasks.filter(
    (task) =>
      (showCancelled || task.status !== "cancelled") &&
      (!priority || task.priority === priority) &&
      (!person || task.assignedTo?.some((p) => p._id === person)) &&
      (!search || task.title?.toLowerCase().includes(search.trim().toLowerCase())),
  );

  // phone: the three pills count what is left and pick one group
  const quickCounts = { overdue: base.filter(isOverdue).length, today: base.filter(isDueToday).length, open: base.filter((task) => !isClosed(task)).length };
  const visible = quick
    ? base.filter((task) => (quick === "overdue" ? isOverdue(task) : quick === "today" ? isDueToday(task) : !isClosed(task)))
    : base;

  const people = useMemo(() => {
    const byId = new Map<string, any>();
    tasks.forEach((task) => task.assignedTo?.forEach((p) => byId.set(p._id, p)));
    return [...byId.values()];
  }, [tasks]);

  // Links (for example from a notification) open the task
  useEffect(() => {
    if (taskId && listId) setPanel({ taskId, subTaskId: subTaskId || undefined, listId });
  }, [taskId, subTaskId, listId]);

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
    // Old link parameters would pull the page back to the linked list
    if (listId || overview) setSearchParams({}, { replace: true });
    selectList(list, workspace, folder);
    setSidebarOpen(false);
  };

  const showOverview = (scope: "workspace" | "folder", id: string) => {
    setSearchParams({ overview: scope, overviewId: id });
    setSidebarOpen(false);
  };

  const creatable = allLists.filter((list) => !list.folder.lock && hasPermission(list.role, "create:task"));
  const canAdd = mine ? creatable.length > 0 : !selectedLock && hasPermission(selectedRole, "create:task");

  const addTask = () => {
    if (mine) return setPickingList(true);
    setSubTaskParent(null);
    setAddTo({ listId: selectedList._id, workspaceId: selectedContext?.workspace?._id });
  };

  const openTask = (task: any) => setPanel({ taskId: task._id, listId: contextOf(task).listId });

  const addSubTask = (task: any, context = contextOf(task)) => {
    setSubTaskParent(task);
    setAddTo({ listId: context.listId, workspaceId: context.workspace?._id });
  };

  const viewProps = {
    tasks: visible,
    highlightedTaskId: panel?.taskId || taskId,
    showPlace: mine,
    permsFor: (task) =>
      task.projectLock ? readOnlyPerms : permsForRole(contextOf(task).role),
    onOpen: openTask,
    onAddSubTask: (task) => addSubTask(task),
    onOpenSubTask: (sub, task) => setPanel({ taskId: task._id, subTaskId: sub._id, listId: contextOf(task).listId }),
    onDeleteSubTask: (sub, task) => setDeleting({ title: sub.title, task, subTaskId: sub._id }),
    onStatus: actions.changeStatus,
    onPriority: actions.changePriority,
    onArchive: actions.archive,
    onUnarchive: actions.unarchive,
    onDelete: (task) => setDeleting({ title: task.title, task }),
  };

  const confirmDelete = async () => {
    const target = deleting;
    setDeleting(null);
    if (target.subTaskId) await actions.removeSubTask(target.task._id, target.subTaskId);
    else await actions.remove(target.task);
    // Do not leave a panel open on something that is gone
    if (panel?.taskId === target.task._id) {
      if (target.subTaskId) setPanel({ ...panel, subTaskId: undefined });
      else closePanel();
    }
  };

  /* The open task may not be in the visible set (a link, or another filter). */
  const panelTask = panel && tasks.find((task) => task._id === panel.taskId);
  const panelList = panel && allLists.find((list) => list._id === panel.listId);
  const panelContext = panelTask
    ? contextOf(panelTask)
    : {
        listId: panel?.listId,
        list: panelList,
        workspace: panelList?.workspace,
        folderName: panelList?.folderName,
        role: panelList?.role,
      };

  const closePanel = () => {
    setPanel(null);
    dropLink();
  };

  const sidebarContent = (
    <WorkspaceTree
      plain={!isDesktop}
      mine={mine}
      onShowMine={showMine}
      loading={wsLoading && !workspaceTree}
      error={wsError ? <ErrorState text={t("tasks.loadFailed")} onRetry={refetchTree} /> : null}
      activeListId={overview ? null : selectedList?._id}
      activeStatsId={overview ? overviewId : null}
      onShowStats={showOverview}
      onSelectList={handleSelectList}
      workspaceTree={workspaceTree}
      refetchTree={refetchTree}
      {...sidebar.openers}
    />
  );

  // phone: what is on in the filter sheet
  const sheetCount = [priority, person].filter(Boolean).length + Number(showCancelled) + Number(showArchived);

  const addControl = canAdd && (

              <Popover open={pickingList} onOpenChange={(open) => !open && setPickingList(false)}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    onClick={addTask}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-white hover:bg-portal-hover shadow-pill max-md:h-11 max-md:w-11 max-md:justify-center max-md:px-0"
                  >
                    <Plus className="h-4 w-4" />
                    <span className="max-md:sr-only">{t("tasks.newTask")}</span>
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
            
  );

  const control = "h-10 rounded-full bg-white px-3 text-sm text-slate-700 focus:border-primary focus:outline-none";
  const chip = (active: boolean) =>
    cn(control, "font-medium", active && "border-primary bg-blue-50 text-primary");

  return (
    <>
      <div className="flex w-full min-w-0 gap-4 py-3 sm:py-6">
        {isDesktop && <aside className="w-[300px] min-w-0 shrink-0">{sidebarContent}</aside>}

        {!isDesktop && (
          <>
            {sidebarOpen && <div className="fixed inset-0 z-40 bg-black/50" onClick={() => setSidebarOpen(false)} />}
            <div
              className={cn(
                "fixed top-0 z-50 h-full w-[85%] max-w-sm overflow-y-auto bg-white p-3 shadow-2xl transition-transform duration-300 ltr:left-0 rtl:right-0",
                sidebarOpen ? "translate-x-0" : "ltr:-translate-x-full rtl:translate-x-full",
              )}
            >
              <div className="mb-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label={t("tasks.close")}
                  className="rounded-full bg-slate-100 p-2 text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {sidebarContent}
            </div>
          </>
        )}

        <section className="min-w-0 flex-1 space-y-3">
          {overview ? (
            query.isError ? (
              <ErrorState text={t("tasks.loadFailed")} onRetry={query.refetch} />
            ) : !query.currentData ? (
              <TableSkeleton />
            ) : (
              <Overview
                key={overviewId}
                {...viewProps}
                tasks={tasks}
                name={query.currentData.data.name}
                subtitle={
                  overview === "folder"
                    ? `${t("tasks.overview.title")} · ${query.currentData.data.workspaceName}`
                    : t("tasks.overview.title")
                }
                time={query.currentData.data.time}
                onBack={() => setSearchParams({})}
              />
            )
          ) : (
            <>
          <div className="flex flex-wrap items-center gap-2 max-md:hidden">
            {!isDesktop && (
              <button type="button" onClick={() => setSidebarOpen(true)} aria-label={t("tasks.lists")} className={cn(control, "max-md:flex max-md:flex-1 max-md:items-center max-md:justify-start max-md:gap-2 max-md:px-3 max-md:font-semibold")}>
                <Menu className="h-5 w-5" />
                <span className="md:hidden">{t("tasks.lists")}</span>
              </button>
            )}
            <div className="min-w-0 flex-1 max-md:hidden">
              <h1 className="truncate text-xl font-bold text-slate-900 sm:text-2xl max-md:hidden">
                {mine ? t("tasks.myTasks") : selectedList.name}
              </h1>
              {!mine && (
                <p className="truncate text-xs text-slate-400 max-md:hidden">{selectedContext?.folder?.name}</p>
              )}
            </div>

            {!phone && addControl}
          </div>

          {phone && (
            <div className="flex items-end gap-1.5 pt-2">
              {(["overdue", "today", "open"] as const).map((key) => {
                const box = key === "overdue" ? "bg-destructive/15 text-destructive" : key === "today" ? "bg-brand/30 text-foreground" : "bg-[hsl(223_52%_42%)] text-[#fff]";
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={quick === key}
                    onClick={() => setQuick(quick === key ? "" : key)}
                    className="min-w-0 text-start"
                    style={{ flex: `${quickCounts[key]} 1 4.75rem` }}
                  >
                    <span className="block truncate px-1 pb-1 text-caption text-muted-foreground">{t(`tasks.phone.${key}`)}</span>
                    <span className={cn("flex h-11 items-center rounded-full px-4 text-label font-semibold transition", box, quick === key && "ring-2 ring-foreground")}>
                      <bdi>{quickCounts[key]}</bdi>
                    </span>
                  </button>
                );
              })}
              {addControl}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {phone && (
              <button type="button" onClick={() => setSidebarOpen(true)} aria-label={t("tasks.lists")} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-foreground">
                <Menu className="h-5 w-5" />
              </button>
            )}
            <div className="flex rounded-full bg-white p-1 max-md:min-w-0 max-md:flex-1 max-md:basis-[calc(100%-3.5rem)]">
              {VIEWS.map(({ key, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => changeView(key)}
                  aria-pressed={view === key}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold max-md:flex-1 max-md:justify-center max-md:whitespace-nowrap max-md:px-1",
                    view === key ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-50",
                  )}
                >
                  <Icon className="h-4 w-4 max-md:hidden" />
                  {t(`tasks.views.${key}`)}
                </button>
              ))}
            </div>

            <label className="relative min-w-[160px] flex-1 sm:max-w-xs max-md:min-w-0 max-md:basis-[calc(100%-3.5rem)]">
              <Search className="pointer-events-none absolute top-3 h-4 w-4 text-slate-400 ltr:left-3 rtl:right-3" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("tasks.search")}
                className={cn(control, "w-full ps-9")}
              />
            </label>

            <span className="md:hidden">
              <FilterButton ns="tasks" count={sheetCount} onClick={() => setFilterSheet(true)} />
            </span>

            <select value={priority} onChange={(e) => setPriority(e.target.value)} className={cn(control, "max-md:hidden")}>
              <option value="">{t("tasks.allPriorities")}</option>
              {["low", "medium", "high", "urgent"].map((key) => (
                <option key={key} value={key}>
                  {t(`tasks.priorities.${key}`)}
                </option>
              ))}
            </select>

            {!mine && (
              <select value={person} onChange={(e) => setPerson(e.target.value)} className={cn(control, "max-md:hidden")}>
                <option value="">{t("tasks.allPeople")}</option>
                {people.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            )}

            <button type="button" aria-pressed={showCancelled} onClick={() => setShowCancelled((v) => !v)} className={cn(chip(showCancelled), "max-md:hidden")}>
              {t("tasks.showCancelled")}
            </button>
            <button type="button" aria-pressed={showArchived} onClick={() => setShowArchived((v) => !v)} className={cn(chip(showArchived), "max-md:hidden")}>
              {t("tasks.showArchived")}
            </button>
          </div>

          {selectedLock && <ProjectLockNote lock={selectedLock} />}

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
            </>
          )}
          {overview && !isDesktop && (
            <button type="button" onClick={() => setSidebarOpen(true)} aria-label={t("tasks.lists")} className={control}>
              <Menu className="h-5 w-5" />
            </button>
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

      {panel && (
        <TaskPanel
          taskId={panel.taskId}
          subTaskId={panel.subTaskId}
          listId={panel.listId}
          place={[panelContext.folderName, panelContext.list?.name].filter(Boolean).join(" · ")}
          permissions={lockOfList(panel.listId) ? readOnlyPerms : permsForRole(panelContext.role)}
          onClose={closePanel}
          onOpenSubTask={(id) => setPanel({ ...panel, subTaskId: id })}
          onBackToTask={() => setPanel({ ...panel, subTaskId: undefined })}
          onAddSubTask={(task) => addSubTask(task, panelContext as any)}
          onDelete={(entity) =>
            setDeleting(
              panel.subTaskId
                ? { title: entity.title, task: { _id: panel.taskId, context: panelTask?.context }, subTaskId: panel.subTaskId }
                : { title: entity.title, task: panelTask || entity },
            )
          }
          onChanged={query.refetch}
        />
      )}

      {filterSheet && (
        <FilterSheet
          ns="tasks"
          count={sheetCount}
          onClose={() => setFilterSheet(false)}
          onClear={() => {
            setPriority("");
            setPerson("");
            setShowCancelled(false);
            setShowArchived(false);
          }}
          groups={[
            {
              label: t("tasks.filters.priority"),
              value: priority || "all",
              options: ["low", "medium", "high", "urgent"].map((key) => ({ value: key, label: t(`tasks.priorities.${key}`) })),
              onChange: (value) => setPriority(value === "all" ? "" : value),
            },
            ...(mine
              ? []
              : [
                  {
                    label: t("tasks.filters.person"),
                    value: person || "all",
                    options: people.map((p) => ({ value: p._id, label: p.fullName })),
                    onChange: (value: string) => setPerson(value === "all" ? "" : value),
                  },
                ]),
          ]}
          extra={
            <section>
              <h3 className="mb-2 px-1 text-caption font-medium uppercase tracking-wide text-muted-foreground">{t("tasks.filters.alsoShow")}</h3>
              <div className="flex flex-wrap gap-2">
                {[
                  { on: showCancelled, toggle: () => setShowCancelled((v) => !v), label: t("tasks.showCancelled") },
                  { on: showArchived, toggle: () => setShowArchived((v) => !v), label: t("tasks.showArchived") },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    aria-pressed={item.on}
                    onClick={item.toggle}
                    className={cn("h-10 rounded-full px-4 text-label font-semibold transition", item.on ? "bg-primary text-white" : "bg-white text-foreground")}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </section>
          }
        />
      )}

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

      {/* The panel has its own timer, and the floating one would cover its buttons */}
      {!panel && <GlobalTaskTimer tasksMap={Object.fromEntries(tasks.map((task) => [task._id, task.title]))} />}
    </>
  );
};

export default TasksPage;
