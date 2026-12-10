import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Menu,
  Filter,
  Plus,
  X,
  ChevronLeft,
  Archive,
  LayoutDashboard,
} from "@/components/icons";

import { useTopbar } from "@/hooks/Topbar/useTopbar";
import TasksTableView from "@/components/Tasks/TasksTableView";
import TasksTableViewMobile from "@/components/Tasks/mobile/TasksTableView.mobile";
import TaskFilters from "@/components/Tasks/TaskFilters";
import TaskFiltersMobile from "@/components/Tasks/mobile/TaskFilters.mobile";
import FolderSidebar from "@/components/Tasks/FolderSidebar";
import FolderSidebarMobile from "@/components/Tasks/mobile/FolderSidebar.mobile";

import { useGetAllTasksQuery, useGetTaskByIdQuery } from "@/rtk/Tasks/tasksApi";
import { useGetWorkspaceTreeQuery } from "@/rtk/Tasks/workspaceApi";

import AddTaskModal from "@/components/Tasks/CreateModels/AddTaskModal";
import TaskDetailsModal from "@/components/Tasks/DetailsModels/TaskDetailsModal";

import { Button } from "@/components/ui/button";

import AddSubTaskModal from "@/components/Tasks/CreateModels/AddSubTaskModal";
import TaskChecklistModal from "@/components/Tasks/DetailsModels/TaskChecklistModal";
import GlobalTaskTimer from "@/components/Tasks/GlobalTaskTimer";

import { useToast } from "@/hooks/use-toast";
import { useTaskActions } from "@/hooks/Tasks/useTaskActions";
import { useTaskListSelection } from "@/hooks/Tasks/useTaskListSelection";
import { TasksSidebarModals, useTasksSidebarModals } from "@/components/Tasks/TasksSidebarModals";
import {
  SidebarSkeleton,
  SidebarSkeletonMobile,
  FiltersSkeleton,
  FiltersSkeletonMobile,
  TableSkeleton,
  TableSkeletonMobile,
  EmptyState,
  ErrorState,
} from "@/components/Tasks/TasksPageStates";
import { useGetSubTaskByIdQuery } from "@/rtk/Tasks/subTasksApi";
import { hasPermission } from "@/lib/permissions";
import { useMediaQuery } from "@/hooks/useMediaQuery";

/* =========================
   PAGE
========================= */

const TasksPage = () => {
  const [searchParams] = useSearchParams();

  const { t, i18n } = useTranslation();
  const { user } = useTopbar();

  const canViewTasksDashboard = Boolean(user?.isWorkspaceOwner);

  const taskDashboardLabel = t("navigation.tasksDashboard", {
    defaultValue: i18n.language.startsWith("ar")
      ? "لوحة تحكم المهام"
      : "Tasks Dashboard",
  });

  const workspaceId = searchParams.get("workspaceId");
  const folderId = searchParams.get("folderId");
  const listId = searchParams.get("listId");

  const taskId = searchParams.get("taskId");
  const subTaskId = searchParams.get("subTaskId");

  const type = searchParams.get("type");
  const mode = searchParams.get("mode");

  const [filters, setFilters] = useState({});
  const [openTaskModal, setOpenTaskModal] = useState(false);

  const [subTaskParent, setSubTaskParent] = useState(null);

  const [editTask, setEditTask] = useState(null);
  const [detailsTask, setDetailsTask] = useState(null);
  const [checklistTask, setChecklistTask] = useState(null);

  const [showArchived, setShowArchived] = useState(false);

  const { toast } = useToast();

  const isMobile = useMediaQuery("(max-width: 640px)");
  const isTablet = useMediaQuery("(min-width: 641px) and (max-width: 1024px)");
  const isDesktop = useMediaQuery("(min-width: 1025px)");

  const [showFilters, setShowFilters] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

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

  const { selectedList, selectedContext, selectList } = useTaskListSelection(
    workspaceTree,
    { workspaceId, folderId, listId, type },
    () => setShowArchived(false),
  );

  const {
    data: tasksData,
    isLoading: tasksLoading,
    isFetching: tasksFetching,
    error: tasksError,
    refetch: refetchTasks,
  } = useGetAllTasksQuery(
    {
      listId: selectedList?._id || "",
      ...filters,
      includeArchived: showArchived,
    },
    {
      skip: !selectedList,
      refetchOnFocus: true,
      refetchOnReconnect: true,
    },
  );

  const {
    handleDeleteTask,
    handleDeleteSubTask,
    handleArchiveTask,
    handleUnarchiveTask,
    handleChangePriority,
    handleChangeStatus,
  } = useTaskActions(selectedList, refetchTasks);

  const tasks = tasksData?.data || [];

  useEffect(() => {
    if (!editTask) return;

    const currentEntity = editTask?.data || editTask;

    if (!currentEntity?._id) return;

    const currentType =
      editTask?.type === "subtask" || Boolean(currentEntity?.task)
        ? "subtask"
        : "task";

    let freshEntity = null;

    if (currentType === "task") {
      freshEntity = tasks.find((task) => task._id === currentEntity._id);
    }

    if (currentType === "subtask") {
      for (const task of tasks) {
        const foundSubTask = task.subTasks?.find(
          (subTask) => subTask._id === currentEntity._id,
        );

        if (foundSubTask) {
          freshEntity = foundSubTask;
          break;
        }
      }
    }

    if (!freshEntity) return;

    if (freshEntity.updatedAt === currentEntity.updatedAt) {
      return;
    }

    setEditTask((previous) => {
      if (!previous) return previous;

      if (previous?.data) {
        return {
          ...previous,
          data: freshEntity,
        };
      }

      return freshEntity;
    });
  }, [tasks, editTask]);

  const { data: singleTaskData } = useGetTaskByIdQuery(
    {
      listId: listId || "",
      id: taskId || "",
    },
    {
      skip: !taskId || !listId,
    },
  );

  const singleTask = singleTaskData?.data;

  const { data: singleSubTaskData } = useGetSubTaskByIdQuery(
    {
      taskId: taskId || "",
      subTaskId: subTaskId || "",
    },
    {
      skip: !subTaskId || !taskId,
    },
  );

  const singleSubTask = singleSubTaskData?.data;

  const shouldShowFullSkeleton = (tasksLoading || tasksFetching) && !tasksData;
  const isFirstWorkspaceLoad = wsLoading && !workspaceTree;

  const allLists = useMemo(() => {
    const tree = Array.isArray(workspaceTree)
      ? workspaceTree
      : workspaceTree?.data || [];

    const lists = [];
    tree.forEach((workspace) => {
      (workspace.folders || []).forEach((folder) => {
        (folder.lists || []).forEach((list) => {
          lists.push({
            ...list,
            folderName: folder.name,
            workspaceName: workspace.name,
            folderId: folder._id,
            workspaceId: workspace._id,
          });
        });
      });
    });

    return lists;
  }, [workspaceTree]);

  useEffect(() => {
    if (!taskId || !singleTask || subTaskId) {
      return;
    }

    if (mode === "edit") {
      setEditTask(singleTask);
    }

    if (mode === "details") {
      setDetailsTask(singleTask);
    }

    if (mode === "checklist") {
      setChecklistTask(singleTask);
    }
  }, [singleTask, taskId, subTaskId, mode]);

  useEffect(() => {
    if (!singleSubTask || !subTaskId) {
      return;
    }

    const subTaskEntity = {
      type: "subtask",
      data: singleSubTask,
    };

    if (mode === "edit") {
      setEditTask(subTaskEntity);
    }

    if (mode === "details") {
      setDetailsTask(subTaskEntity);
    }

    if (mode === "checklist") {
      setChecklistTask(subTaskEntity);
    }
  }, [singleSubTask, subTaskId, mode]);

  const listRole =
    selectedContext?.listRole || selectedList?.listRole || "viewer";

  const permissions = useMemo(() => {
    const hasSelectedList = Boolean(selectedList?._id);

    return {
      canCreateTask: hasSelectedList && hasPermission(listRole, "create:task"),

      canUpdateTask: hasSelectedList && hasPermission(listRole, "update:task"),

      canDeleteTask: hasSelectedList && hasPermission(listRole, "delete:task"),

      canManageMembers:
        hasSelectedList && hasPermission(listRole, "manage:members"),

      canUpdateDates:
        hasSelectedList && ["manager", "owner"].includes(listRole),
    };
  }, [selectedList?._id, listRole]);

  const checklistContext = useMemo(() => {
    const entity = checklistTask?.data || checklistTask;

    if (!entity?._id) {
      return {
        entity: null,
        entityType: "task",
        parentTaskId: null,
      };
    }

    const parentIdFromEntity =
      typeof entity.task === "object" ? entity.task?._id : entity.task || null;

    const parentTaskFromTasks = tasks.find((task) =>
      task.subTasks?.some((subTask) => subTask._id === entity._id),
    );

    const openedSubTaskFromUrl = Boolean(subTaskId) && entity._id === subTaskId;

    const isSubTask =
      checklistTask?.type === "subtask" ||
      Boolean(parentIdFromEntity) ||
      Boolean(parentTaskFromTasks) ||
      openedSubTaskFromUrl;

    return {
      entity,
      entityType: isSubTask ? "subtask" : "task",

      parentTaskId: isSubTask
        ? parentIdFromEntity || parentTaskFromTasks?._id || taskId || null
        : null,
    };
  }, [checklistTask, tasks, taskId, subTaskId]);

  const TasksTable: any = isMobile || isTablet ? TasksTableViewMobile : TasksTableView;

  const handleOpenAddTask = () => {
    if (!selectedList?._id) {
      toast({
        title: "No List Selected",
        description: "Please select a list first to create a task.",
        variant: "destructive",
      });

      return;
    }

    if (!permissions.canCreateTask) {
      toast({
        title: "Permission Denied",
        description: "You don't have permission to create tasks in this list.",
        variant: "destructive",
      });

      return;
    }

    setSubTaskParent(null);
    setOpenTaskModal(true);
  };

  const highlightedTaskId = taskId || null;

  const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

  const renderSkeletons = () => {
    if (shouldShowFullSkeleton) {
      return isMobile ? (
        <>
          <FiltersSkeletonMobile />
          <TableSkeletonMobile />
        </>
      ) : (
        <>
          <FiltersSkeleton />
          <TableSkeleton />
        </>
      );
    }
    return null;
  };

  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [sidebarOpen]);

  const handleSelectList = (list, workspace, folder) => {
    selectList(list, workspace, folder);

    if (isMobile || isTablet) {
      setSidebarOpen(false);
    }
  };

  return (
    <>
      <div className="mx-auto max-w-7xl px-2 py-3 sm:px-6 sm:py-6 lg:px-8 w-full">
        <div className="flex h-full min-w-0 gap-2 sm:gap-4">
          {/* ========== SIDEBAR  ========== */}
          {isDesktop && (
            <div className="hidden lg:block w-[260px] shrink-0 min-w-0">
              {isFirstWorkspaceLoad && <SidebarSkeleton />}

              {!isFirstWorkspaceLoad && wsError && (
                <ErrorState
                  text="Failed to load workspace"
                  onRetry={refetchTree}
                />
              )}

              {!isFirstWorkspaceLoad && workspaceTree && (
                <FolderSidebar
                  onSelectList={handleSelectList}
                  workspaceTree={workspaceTree}
                  refetchTree={refetchTree}
                  {...sidebar.openers}
                />
              )}
            </div>
          )}

          {/* ========== MOBILE / TABLET SIDEBAR ========== */}
          {(isMobile || isTablet) && (
            <>
              {sidebarOpen && (
                <div
                  className="fixed inset-0 bg-black/50 z-40"
                  onClick={() => setSidebarOpen(false)}
                />
              )}

              <div
                className={`fixed top-0 left-0 h-full w-[85%] max-w-sm bg-white shadow-2xl z-50 transition-transform duration-300 ease-in-out ${
                  sidebarOpen ? "translate-x-0" : "-translate-x-full"
                }`}
              >
                <div className="h-full overflow-y-auto">
                  {isFirstWorkspaceLoad ? (
                    <div className="p-4">
                      <SidebarSkeletonMobile />
                    </div>
                  ) : wsError ? (
                    <div className="p-4">
                      <ErrorState
                        text="Failed to load workspace"
                        onRetry={refetchTree}
                      />
                    </div>
                  ) : workspaceTree ? (
                    <FolderSidebarMobile
                      onSelectList={handleSelectList}
                      workspaceTree={workspaceTree}
                      refetchTree={refetchTree}
                      onClose={() => setSidebarOpen(false)}
                      {...sidebar.openers}
                    />
                  ) : null}
                </div>
              </div>
            </>
          )}

          <div className="min-w-0 flex-1 space-y-3 sm:space-y-4">
            {(isMobile || isTablet) && (
              <div className="flex items-center justify-between gap-2 bg-white p-2 sm:p-3 rounded-2xl border border-slate-200 shadow-sm">
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                  aria-label="Open sidebar"
                >
                  <Menu className="h-5 w-5 text-slate-600" />
                </button>

                <h1 className="text-sm sm:text-base font-semibold text-slate-800 min-w-0 flex-1 truncate text-center">
                  {selectedList?.name || "Tasks"}
                </h1>

                <div className="flex items-center gap-1">
                  {canViewTasksDashboard && (
                    <Link
                      to="/tasks/dashboard"
                      className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100"
                      aria-label={taskDashboardLabel}
                      title={taskDashboardLabel}
                    >
                      <LayoutDashboard className="h-5 w-5" />
                    </Link>
                  )}

                  <button
                    onClick={handleOpenAddTask}
                    className={`p-2 rounded-lg transition-colors ${
                      selectedList && permissions.canCreateTask
                        ? "bg-blue-600 text-white hover:bg-blue-700"
                        : "bg-blue-600 text-white hover:bg-blue-700"
                    }`}
                    aria-label="Add task"
                    title={
                      !selectedList
                        ? "Select a list first"
                        : !permissions.canCreateTask
                          ? "You don't have permission"
                          : "Add task"
                    }
                  >
                    <Plus className="h-5 w-5" />
                  </button>

                  {selectedList && (
                    <button
                      onClick={() => setShowFilters(!showFilters)}
                      className={`p-2 rounded-lg transition-colors ${
                        showFilters
                          ? "bg-blue-100 text-blue-600"
                          : "hover:bg-slate-100 text-slate-600"
                      }`}
                      aria-label="Toggle filters"
                    >
                      <Filter className="h-5 w-5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {isDesktop && (
              <div className="flex justify-end items-center gap-2">
                {canViewTasksDashboard && (
                  <Link
                    to="/tasks/dashboard"
                    className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
                    title={taskDashboardLabel}
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    {taskDashboardLabel}
                  </Link>
                )}

                {selectedList && (
                  <Button
                    onClick={() => setShowArchived((prev) => !prev)}
                    variant="outline"
                    className={`h-11 rounded-xl px-5 font-medium shadow-sm transition-colors shrink-0 ${
                      showArchived
                        ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <Archive className="mr-2 h-4 w-4" />
                    {showArchived ? "Showing Archived" : "Show Archived"}
                  </Button>
                )}

                <Button
                  onClick={handleOpenAddTask}
                  className="h-11 rounded-xl bg-blue-600 px-5 font-medium text-white shadow-lg hover:bg-blue-700 transition-colors shrink-0"
                >
                  + Add Task
                </Button>
              </div>
            )}

            {(isMobile || isTablet) && selectedList && showFilters && (
              <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 shadow-sm animate-slideDown">
                <TaskFiltersMobile
                  onChange={setFilters}
                  onClose={() => setShowFilters(false)}
                />
              </div>
            )}

            {isDesktop && selectedList && <TaskFilters onChange={setFilters} />}

            {isOffline && (
              <div className="rounded-2xl bg-red-50 px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm text-red-700">
                ⚠️ You are offline. Changes may not be saved.
              </div>
            )}

            {!selectedList && <EmptyState text="Select a list to view tasks" />}

            {selectedList && renderSkeletons()}

            {selectedList && tasksError && (
              <ErrorState text="Failed to load tasks" onRetry={refetchTasks} />
            )}

            {selectedList &&
              !tasksLoading &&
              !tasksFetching &&
              !tasksError &&
              tasks.length === 0 && (
                <EmptyState
                  text={
                    showArchived
                      ? "No archived tasks in this list"
                      : "No tasks yet"
                  }
                />
              )}

            {selectedList && tasks.length > 0 && (
              <TasksTable
                tasks={tasks}
                permissions={permissions}
                listId={selectedList?._id}
                highlightedTaskId={highlightedTaskId}
                onChangePriority={handleChangePriority}
                onAddSubTask={(task) => {
                  setSubTaskParent(task);
                  setOpenTaskModal(true);
                }}
                onOpenEditModal={setEditTask}
                onChangeStatus={handleChangeStatus}
                onArchiveTask={handleArchiveTask}
                onUnarchiveTask={handleUnarchiveTask}
                onOpenDetailsModal={setDetailsTask}
                onOpenChecklistModal={setChecklistTask}
                onDeleteTask={handleDeleteTask}
                onDeleteSubTask={handleDeleteSubTask}
                toast={toast}
              />
            )}
          </div>
        </div>
      </div>

      {/* ========== MODALS ========== */}

      {!subTaskParent ? (
        <AddTaskModal
          isOpen={openTaskModal}
          onClose={() => setOpenTaskModal(false)}
          listId={selectedList?._id}
          allLists={allLists}
          workspaceId={selectedContext?.workspace?._id}
        />
      ) : (
        <AddSubTaskModal
          isOpen={openTaskModal}
          onClose={() => setOpenTaskModal(false)}
          taskId={subTaskParent?._id}
          listId={selectedList?._id}
          workspaceId={selectedContext?.workspace?._id}
          refetchTasks={refetchTasks}
        />
      )}
      <TaskDetailsModal
        entity={detailsTask?.data || detailsTask}
        entityType={
          detailsTask?.type === "subtask" ||
          Boolean((detailsTask?.data || detailsTask)?.task)
            ? "subtask"
            : "task"
        }
        mode="view"
        isOpen={Boolean(detailsTask)}
        onClose={() => setDetailsTask(null)}
        workspace={selectedContext?.workspace || null}
        folderName={selectedContext?.folder?.name || null}
        listName={selectedContext?.list || selectedList || null}
        permissions={permissions}
        refetchTasks={refetchTasks}
      />
      <TaskDetailsModal
        entity={editTask?.data || editTask}
        entityType={editTask?.type === "subtask" ? "subtask" : "task"}
        mode="edit"
        isOpen={Boolean(editTask)}
        onClose={() => setEditTask(null)}
        workspace={selectedContext?.workspace || null}
        folderName={selectedContext?.folder?.name || null}
        listName={selectedContext?.list || selectedList || null}
        permissions={permissions}
        refetchTasks={refetchTasks}
      />

      <TaskChecklistModal
        isOpen={Boolean(checklistContext.entity)}
        onClose={() => setChecklistTask(null)}
        entityType={checklistContext.entityType}
        entityId={checklistContext.entity?._id ?? null}
        parentTaskId={checklistContext.parentTaskId}
        listId={selectedList?._id ?? listId ?? null}
        canEdit={Boolean(permissions.canUpdateTask)}
      />

      <TasksSidebarModals
        modals={sidebar}
        workspaceId={selectedContext?.workspace?._id}
        refetchTree={refetchTree}
      />

      <GlobalTaskTimer
        tasksMap={Object.fromEntries(tasks.map((t) => [t._id, t.title]))}
      />
    </>
  );
};

export default TasksPage;
