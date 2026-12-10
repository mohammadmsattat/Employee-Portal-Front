import React, { useState, useEffect, useRef } from "react";
import {
  ChevronDown,
  ChevronRight,
  Circle,
  CheckCircle2,
  Users,
  Plus,
  Pencil,
  ListChecks,
  Trash2,
  Eye,
  Archive,
  ArchiveRestore,
} from "lucide-react";

import DeleteConfirmModal from "../DeleteConfirmModal";
import TaskViewModal from "./TaskViewModal";
import SubTaskViewModal from "./SubTaskViewModal";
import StatusDropdown from "./StatusDropdown";
import PriorityDropdown, { type TaskPriority } from "./PriorityDropdown";

const formatDate = (date: string | Date | null) => {
  if (!date) return "—";
  return new Date(date).toLocaleDateString();
};

// ===== HELPER: Calculate Progress =====
const calculateProgress = (task: any) => {
  const subTasks = task.subTasks || [];

  if (subTasks.length === 0) {
    return task.status === "done" ? 100 : 0;
  }

  const completed = subTasks.filter((st: any) => st.status === "done").length;
  return Math.round((completed / subTasks.length) * 100);
};

interface TasksTableViewProps {
  tasks?: any[];
  permissions?: any;
  listId?: string;
  onAddSubTask?: (task: any) => void;
  onOpenEditModal?: (data: any) => void;
  onOpenDetailsModal?: (task: any) => void;
  highlightedTaskId?: string | null;
  onOpenChecklistModal?: (task: any) => void;
  onChangeStatus?: (task: any, newStatus: string) => Promise<void> | void;
  onChangePriority?: (
    task: any,
    newPriority: TaskPriority,
  ) => Promise<void> | void;
  onArchiveTask?: (task: any) => Promise<void> | void;
  onUnarchiveTask?: (task: any) => Promise<void> | void;
  onDeleteTask?: (taskId: string) => Promise<void> | void;
  onDeleteSubTask?: (data: {
    taskId: string;
    subTaskId: string;
  }) => Promise<void> | void;
  toast?: (data: any) => void;
}

const TasksTableView = ({
  tasks = [],
  permissions,
  listId,
  // ACTIONS
  onAddSubTask,
  onOpenEditModal,
  onOpenDetailsModal,
  highlightedTaskId,
  onOpenChecklistModal,
  onChangeStatus,
  onChangePriority,
  onArchiveTask,
  onUnarchiveTask,
  // DELETE
  onDeleteTask,
  onDeleteSubTask,
  toast,
}: TasksTableViewProps) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const [deleteState, setDeleteState] = useState<{
    open: boolean;
    type: string | null;
    taskId: string | null;
    subTaskId: string | null;
    title: string;
  }>({
    open: false,
    type: null,
    taskId: null,
    subTaskId: null,
    title: "",
  });

  const [deleteLoading, setDeleteLoading] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [updatingPriorityTaskId, setUpdatingPriorityTaskId] = useState<
    string | null
  >(null);
  const [archivingTaskId, setArchivingTaskId] = useState<string | null>(null);

  // ✅ State for Task View Modal
  const [viewTask, setViewTask] = useState<any>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  // ✅ State for SubTask View Modal
  const [viewSubTask, setViewSubTask] = useState<any>(null);
  const [isSubTaskViewModalOpen, setIsSubTaskViewModalOpen] = useState(false);

  // ✅ Highlight state
  const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});
  const [highlightedRow, setHighlightedRow] = useState<string | null>(null);

  // ✅ Effect للـ highlight + scroll
  useEffect(() => {
    if (!highlightedTaskId) return;

    const timer = setTimeout(() => {
      const row = rowRefs.current[highlightedTaskId];

      if (row) {
        row.scrollIntoView({ behavior: "smooth", block: "center" });
        setHighlightedRow(highlightedTaskId);

        setTimeout(() => setHighlightedRow(null), 3000);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [highlightedTaskId, tasks]);

  const toggle = (taskId: string) => {
    setExpanded((prev) => ({
      ...prev,
      [taskId]: !prev[taskId],
    }));
  };

  const handleViewTask = (task: any) => {
    setViewTask(task);
    setIsViewModalOpen(true);
  };

  const handleViewSubTask = (subTask: any) => {
    setViewSubTask(subTask);
    setIsSubTaskViewModalOpen(true);
  };

  const handleDelete = async () => {
    try {
      setDeleteLoading(true);

      if (deleteState.type === "task" && deleteState.taskId) {
        await onDeleteTask?.(deleteState.taskId);
      }

      if (
        deleteState.type === "subtask" &&
        deleteState.taskId &&
        deleteState.subTaskId
      ) {
        await onDeleteSubTask?.({
          taskId: deleteState.taskId,
          subTaskId: deleteState.subTaskId,
        });
      }

      setDeleteState({
        open: false,
        type: null,
        taskId: null,
        subTaskId: null,
        title: "",
      });
    } catch (err) {
      console.log(err);
    } finally {
      setDeleteLoading(false);
    }
  };

  const getProgressColor = (progress: number) => {
    if (progress === 100) return "bg-emerald-500";
    if (progress >= 70) return "bg-blue-500";
    if (progress >= 40) return "bg-amber-500";
    return "bg-slate-400";
  };

  const getStatusConfig = (status: string) => {
    const configs: Record<
      string,
      { label: string; className: string; dot: string }
    > = {
      todo: {
        label: "To Do",
        className: "bg-slate-100 text-slate-600 border-slate-200",
        dot: "bg-slate-400",
      },
      in_progress: {
        label: "In Progress",
        className: "bg-blue-50 text-blue-600 border-blue-200",
        dot: "bg-blue-500",
      },
      review: {
        label: "Review",
        className: "bg-amber-50 text-amber-600 border-amber-200",
        dot: "bg-amber-500",
      },
      done: {
        label: "Done",
        className: "bg-emerald-50 text-emerald-600 border-emerald-200",
        dot: "bg-emerald-500",
      },
      cancelled: {
        label: "Cancelled",
        className: "bg-red-50 text-red-600 border-red-200",
        dot: "bg-red-500",
      },
      pending: {
        label: "Pending",
        className: "bg-yellow-50 text-yellow-600 border-yellow-200",
        dot: "bg-yellow-500",
      },
      on_hold: {
        label: "On Hold",
        className: "bg-purple-50 text-purple-600 border-purple-200",
        dot: "bg-purple-500",
      },
    };

    return (
      configs[status] || {
        label: status?.replace("_", " ") || "—",
        className: "bg-slate-50 text-slate-500 border-slate-200",
        dot: "bg-slate-400",
      }
    );
  };

  const getPriorityConfig = (priority: string) => {
    const configs: Record<
      string,
      { label: string; className: string; dot: string }
    > = {
      low: {
        label: "Low",
        className: "bg-slate-50 text-slate-500 border-slate-200",
        dot: "bg-slate-400",
      },
      medium: {
        label: "Medium",
        className: "bg-blue-50 text-blue-600 border-blue-200",
        dot: "bg-blue-500",
      },
      high: {
        label: "High",
        className: "bg-amber-50 text-amber-600 border-amber-200",
        dot: "bg-amber-500",
      },
      urgent: {
        label: "Urgent",
        className: "bg-red-50 text-red-600 border-red-200",
        dot: "bg-red-500",
      },
    };

    return (
      configs[priority] || {
        label: priority || "—",
        className: "bg-slate-50 text-slate-500 border-slate-200",
        dot: "bg-slate-400",
      }
    );
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const config = getStatusConfig(status);

    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${config.className}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
        {config.label}
      </span>
    );
  };

  const PriorityBadge = ({ priority }: { priority?: string | null }) => {
    const config = getPriorityConfig(priority || "");

    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${config.className}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
        {config.label}
      </span>
    );
  };

  return (
    <div>
      <>
        <style>{`
          @keyframes pulse-highlight {
            0%, 100% { background-color: rgb(254 249 195); }
            50% { background-color: rgb(253 224 71); }
          }
          .animate-highlight {
            animation: pulse-highlight 1.5s ease-in-out 2;
          }
        `}</style>

        <div className="bg-white rounded-2xl border border-slate-200/70 overflow-hidden shadow-md">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs">
              <tr>
                <th className="text-left px-4 py-3">Task</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Priority</th>
                <th className="text-left px-4 py-3">Progress</th>
                <th className="text-left px-4 py-3">Due</th>
                <th className="text-left px-4 py-3">Employees</th>
              </tr>
            </thead>

            <tbody>
              {tasks.map((task) => {
                const isOpen = expanded[task._id];
                const subTasks = task.subTasks || [];
                const assigneesCount = task.assignedTo?.length || 0;

                const progress = calculateProgress(task);
                const progressColor = getProgressColor(progress);

                const isArchived = Boolean(task.isArchived);
                const canBeArchived =
                  task.status === "done" || task.status === "cancelled";

                return (
                  <React.Fragment key={task._id}>
                    {/* MAIN TASK */}
                    <tr
                      ref={(el) => {
                        if (el) rowRefs.current[task._id] = el;
                      }}
                      className={`group border-t transition-all duration-500 ${
                        highlightedRow === task._id
                          ? "bg-yellow-100 ring-2 ring-yellow-400 shadow-lg animate-highlight"
                          : isArchived
                            ? "bg-slate-50/50 opacity-80 hover:bg-slate-100"
                            : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-start gap-2">
                          {/* EXPAND */}
                          {subTasks.length > 0 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggle(task._id);
                              }}
                              className="mt-1 shrink-0"
                            >
                              {isOpen ? (
                                <ChevronDown className="h-4 w-4 text-slate-500" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-slate-500" />
                              )}
                            </button>
                          )}

                          {/* TITLE + ACTIONS */}
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-medium ${
                                  isArchived
                                    ? "text-slate-500"
                                    : "text-slate-800"
                                }`}
                              >
                                {task.title}
                              </span>

                              {isArchived && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-700 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap">
                                  <Archive className="h-3 w-3" />
                                  Archived
                                </span>
                              )}

                              {/* HOVER ACTIONS */}
                              <div className="opacity-0 group-hover:opacity-100 transition flex items-center gap-1">
                                {!isArchived && (
                                  <>
                                    {/* ADD SUBTASK */}
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();

                                        if (!permissions?.canUpdateTask) return;

                                        onAddSubTask?.(task);
                                      }}
                                      className="p-1 rounded-md hover:bg-slate-200 text-slate-500 hover:text-blue-600 transition"
                                    >
                                      <Plus className="h-4 w-4" />
                                    </button>

                                    {/* EDIT */}
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();

                                        onOpenEditModal?.({
                                          type: "task",
                                          data: task,
                                        });
                                      }}
                                      className="p-1 rounded-md hover:bg-slate-200 text-slate-500 hover:text-amber-600 transition"
                                    >
                                      <Pencil className="h-4 w-4" />
                                    </button>

                                    {/* CHECKLIST */}
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onOpenChecklistModal?.(task);
                                      }}
                                      className="p-1 rounded-md hover:bg-slate-200 text-slate-500 hover:text-indigo-600 transition"
                                    >
                                      <ListChecks className="h-4 w-4" />
                                    </button>

                                    {/* DETAILS */}
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleViewTask(task);
                                      }}
                                      className="p-1 rounded-md hover:bg-slate-200 text-slate-500 hover:text-emerald-600 transition"
                                    >
                                      <Eye className="h-4 w-4" />
                                    </button>

                                    {/* ARCHIVE - يظهر بس لما status=done */}
                                    {canBeArchived && (
                                      <button
                                        onClick={async (e) => {
                                          e.stopPropagation();
                                          if (!onArchiveTask) return;

                                          try {
                                            setArchivingTaskId(task._id);
                                            await onArchiveTask(task);
                                          } finally {
                                            setArchivingTaskId(null);
                                          }
                                        }}
                                        disabled={archivingTaskId === task._id}
                                        className="p-1 rounded-md hover:bg-amber-100 text-slate-500 hover:text-amber-600 transition disabled:opacity-50"
                                        title="Archive task"
                                      >
                                        <Archive className="h-4 w-4" />
                                      </button>
                                    )}

                                    {/* DELETE */}
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();

                                        if (task.subTasks?.length > 0) {
                                          toast?.({
                                            title: "Cannot delete task",
                                            description:
                                              "You must delete all subtasks first.",
                                            variant: "destructive",
                                          });
                                          return;
                                        }

                                        setDeleteState({
                                          open: true,
                                          type: "task",
                                          taskId: task._id,
                                          subTaskId: null,
                                          title: task.title,
                                        });
                                      }}
                                      className="p-1 rounded-md hover:bg-red-100 text-slate-500 hover:text-red-600 transition"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </>
                                )}

                                {/* UNARCHIVE - يظهر بس لما archived */}
                                {isArchived && (
                                  <button
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      if (!onUnarchiveTask) return;

                                      try {
                                        setArchivingTaskId(task._id);
                                        await onUnarchiveTask(task);
                                      } finally {
                                        setArchivingTaskId(null);
                                      }
                                    }}
                                    disabled={archivingTaskId === task._id}
                                    className="p-1 rounded-md hover:bg-emerald-100 text-slate-500 hover:text-emerald-600 transition disabled:opacity-50"
                                    title="Unarchive task"
                                  >
                                    <ArchiveRestore className="h-4 w-4" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* STATUS */}
                      <td className="px-4 py-3">
                        {isArchived ? (
                          <StatusBadge status={task.status} />
                        ) : (
                          <StatusDropdown
                            status={task.status}
                            onChange={async (newStatus) => {
                              if (!onChangeStatus) return;

                              try {
                                setUpdatingTaskId(task._id);
                                await onChangeStatus(task, newStatus);
                              } finally {
                                setUpdatingTaskId(null);
                              }
                            }}
                            disabled={!permissions?.canUpdateTask}
                            loading={updatingTaskId === task._id}
                          />
                        )}
                      </td>

                      {/* PRIORITY */}
                      <td className="px-4 py-3">
                        {isArchived ? (
                          <PriorityBadge priority={task.priority} />
                        ) : (
                          <PriorityDropdown
                            priority={task.priority}
                            onChange={async (newPriority) => {
                              if (!onChangePriority) return;

                              try {
                                setUpdatingPriorityTaskId(task._id);
                                await onChangePriority(task, newPriority);
                              } finally {
                                setUpdatingPriorityTaskId(null);
                              }
                            }}
                            disabled={!permissions?.canUpdateTask}
                            loading={updatingPriorityTaskId === task._id}
                          />
                        )}
                      </td>

                      {/* PROGRESS */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-24 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${progressColor} rounded-full transition-all duration-500`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>

                          <span className="text-xs text-slate-500 font-medium min-w-[40px]">
                            {progress}%
                          </span>
                        </div>
                      </td>

                      {/* DUE */}
                      <td className="px-4 py-3 text-slate-600">
                        {formatDate(task.dueDate)}
                      </td>

                      {/* EMPLOYEES */}
                      <td className="px-4 py-3 text-slate-600">
                        <div className="flex items-center gap-1">
                          <span>{assigneesCount}</span>
                          <Users className="ml-1 h-4 w-4 text-blue-600" />
                        </div>
                      </td>
                    </tr>

                    {/* SUBTASKS */}
                    {isOpen &&
                      subTasks.map((sub: any) => (
                        <tr
                          key={sub._id}
                          className="group bg-slate-50 border-t text-sm hover:bg-slate-100 transition"
                        >
                          <td className="px-4 py-2 pl-10">
                            <div className="flex items-center gap-2">
                              {sub.status === "done" ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                              ) : (
                                <Circle className="h-4 w-4 text-slate-300" />
                              )}

                              <div className="flex items-center gap-2">
                                <span
                                  className={
                                    sub.status === "done"
                                      ? "line-through text-slate-400"
                                      : "text-slate-700"
                                  }
                                >
                                  {sub.title}
                                </span>

                                <div className="opacity-0 group-hover:opacity-100 transition flex items-center gap-1">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleViewSubTask(sub);
                                    }}
                                    className="p-1 rounded-md hover:bg-slate-200 text-slate-500 hover:text-emerald-600 transition"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </button>

                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();

                                      onOpenEditModal?.({
                                        type: "subtask",
                                        data: sub,
                                        parentTaskId: task._id,
                                      });
                                    }}
                                    className="p-1 rounded-md hover:bg-slate-200 text-slate-500 hover:text-blue-600 transition"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>

                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpenChecklistModal?.(task);
                                    }}
                                    className="p-1 rounded-md hover:bg-slate-200 text-slate-500 hover:text-indigo-600 transition"
                                  >
                                    <ListChecks className="h-4 w-4" />
                                  </button>

                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();

                                      setDeleteState({
                                        open: true,
                                        type: "subtask",
                                        taskId: task._id,
                                        subTaskId: sub._id,
                                        title: sub.title,
                                      });
                                    }}
                                    className="p-1 rounded-md hover:bg-red-100 text-slate-500 hover:text-red-600 transition"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-2 capitalize text-slate-500">
                            {sub.status}
                          </td>

                          <td className="px-4 py-2 capitalize text-slate-500">
                            {sub.priority || "—"}
                          </td>

                          <td className="px-4 py-2">
                            {sub.status === "done" ? (
                              <span className="inline-flex items-center gap-1 text-emerald-600">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span className="text-xs font-medium">
                                  Done
                                </span>
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>

                          <td className="px-4 py-2 text-slate-500">
                            {formatDate(sub.dueDate)}
                          </td>

                          <td className="px-4 py-2 text-slate-500">
                            {sub.assignedTo?.length || 0}
                          </td>
                        </tr>
                      ))}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* TASK VIEW MODAL */}
        <TaskViewModal
          isOpen={isViewModalOpen}
          onClose={() => {
            setIsViewModalOpen(false);
            setViewTask(null);
          }}
          task={viewTask}
          listId={listId}
          onEdit={() => {
            if (viewTask) {
              onOpenEditModal?.({ type: "task", data: viewTask });
              setIsViewModalOpen(false);
            }
          }}
          onChecklist={() => {
            if (viewTask) {
              onOpenChecklistModal?.(viewTask);
              setIsViewModalOpen(false);
            }
          }}
        />

        {/* SUBTASK VIEW MODAL */}
        <SubTaskViewModal
          isOpen={isSubTaskViewModalOpen}
          onClose={() => {
            setIsSubTaskViewModalOpen(false);
            setViewSubTask(null);
          }}
          subTask={viewSubTask}
          onEdit={() => {
            if (viewSubTask) {
              onOpenEditModal?.({
                type: "subtask",
                data: viewSubTask,
                parentTaskId: viewSubTask._id,
              });
              setIsSubTaskViewModalOpen(false);
            }
          }}
          onChecklist={() => {
            if (viewSubTask) {
              onOpenChecklistModal?.(viewSubTask);
              setIsSubTaskViewModalOpen(false);
            }
          }}
          onDelete={() => {
            if (viewSubTask) {
              setDeleteState({
                open: true,
                type: "subtask",
                taskId: viewSubTask._id,
                subTaskId: viewSubTask._id,
                title: viewSubTask.title,
              });
              setIsSubTaskViewModalOpen(false);
            }
          }}
        />

        {/* DELETE MODAL */}
        <DeleteConfirmModal
          isOpen={deleteState.open}
          loading={deleteLoading}
          title={`Delete ${deleteState.type}`}
          description={`Are you sure you want to delete "${deleteState.title}"? This action cannot be undone.`}
          stateName={deleteState.title}
          onClose={() =>
            setDeleteState({
              open: false,
              type: null,
              taskId: null,
              subTaskId: null,
              title: "",
            })
          }
          onConfirm={handleDelete}
        />
      </>
    </div>
  );
};

export default TasksTableView;
