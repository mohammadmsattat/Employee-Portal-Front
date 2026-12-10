// Read-only view of a task or a subtask (isSubTask).
import AttachmentSection from "./Attachments/AttachmentSection";
import { useGetTaskAttachmentsQuery } from "@/rtk/Tasks/attachmentsApi";

import { Modal } from "@/components/ui/modal";
import {
  Calendar,
  Users,
  Paperclip,
  MessageCircle,
  Clock,
  User,
  Tag,
  CheckCircle2,
  Circle,
  AlertCircle,
  Zap,
  Edit2,
  ListChecks,
  Trash2,
  CalendarDays,
  FileText,
  Link2,
  ChevronDown,
  ChevronRight,
  Flag,
  UserCircle,
  Briefcase,
  Ban,
  Pause,
} from "lucide-react";
import { formatDate, formatRelativeTime } from "@/lib/format";

// ==================== CONSTANTS ====================
const STATUS_CONFIG = {
  todo: {
    bg: "bg-slate-100",
    text: "text-slate-700",
    label: "To Do",
    dot: "bg-slate-400",
    icon: Circle,
  },
  in_progress: {
    bg: "bg-blue-100",
    text: "text-blue-700",
    label: "In Progress",
    dot: "bg-blue-500",
    icon: Zap,
  },
  review: {
    bg: "bg-purple-100",
    text: "text-purple-700",
    label: "In Review",
    dot: "bg-purple-500",
    icon: AlertCircle,
  },
  done: {
    bg: "bg-emerald-100",
    text: "text-emerald-700",
    label: "Done",
    dot: "bg-emerald-500",
    icon: CheckCircle2,
  },
  blocked: {
    bg: "bg-red-100",
    text: "text-red-700",
    label: "Blocked",
    dot: "bg-red-500",
    icon: AlertCircle,
  },
  pending: {
    bg: "bg-yellow-100",
    text: "text-yellow-700",
    label: "Pending",
    dot: "bg-yellow-500",
    icon: Clock,
  },
  on_hold: {
    bg: "bg-purple-100",
    text: "text-purple-700",
    label: "On Hold",
    dot: "bg-purple-500",
    icon: Pause,
  },
  cancelled: {
    bg: "bg-red-100",
    text: "text-red-700",
    label: "Cancelled",
    dot: "bg-red-500",
    icon: Ban,
  },
};

const PRIORITY_CONFIG = {
  low: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    label: "Low",
    icon: "low",
  },
  medium: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    label: "Medium",
    icon: "medium",
  },
  high: {
    bg: "bg-orange-100",
    text: "text-orange-700",
    label: "High",
    icon: "high",
  },
  urgent: {
    bg: "bg-red-100",
    text: "text-red-700",
    label: "Urgent",
    icon: "urgent",
  },
};

// ==================== HELPERS ====================

const getDaysUntilDue = (dueDate) => {
  if (!dueDate) return null;
  const now = new Date();
  const due = new Date(dueDate);
  const diff = Number(due) - Number(now);
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  return days;
};

// ==================== SUB-COMPONENTS ====================

// ===== Status Badge =====
const StatusBadge = ({ status }) => {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.todo;
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${config.bg} ${config.text}`}
    >
      <Icon className="w-3.5 h-3.5" />
      {config.label}
    </span>
  );
};

// ===== Priority Badge =====
const PriorityBadge = ({ priority }) => {
  const config = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.medium;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${config.bg} ${config.text}`}
    >
      <Flag className="w-3.5 h-3.5" />
      {config.label}
    </span>
  );
};

// ===== Info Row =====
const InfoRow = ({
  icon: Icon,
  label,
  value,
  children,
  highlight = false,
}: {
  icon: any;
  label: string;
  value?: any;
  children?: React.ReactNode;
  highlight?: boolean;
}) => (
  <div
    className={`flex items-center gap-3 py-2.5 ${highlight ? "bg-blue-50/50 -mx-2 px-2 rounded-lg" : ""}`}
  >
    <div className="shrink-0">
      <Icon className="h-4.5 w-4.5 text-slate-400" />
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
        {label}
      </p>
      {children || (
        <p className="text-sm font-medium text-slate-700 mt-0.5 break-words">
          {value || "—"}
        </p>
      )}
    </div>
  </div>
);

// ===== Assignee Avatar =====
const AssigneeAvatar = ({ user, size = "sm" }) => {
  const sizeClasses = {
    sm: "w-7 h-7 text-[9px]",
    md: "w-9 h-9 text-xs",
    lg: "w-11 h-11 text-sm",
  };

  return (
    <div
      className={`shrink-0 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center font-bold text-white shadow-md ring-2 ring-white ${sizeClasses[size]}`}
    >
      {user?.fullName?.charAt(0)?.toUpperCase() || "U"}
    </div>
  );
};

// ===== Tag Item =====
const TagItem = ({ tag }) => {
  const colors = [
    "bg-indigo-50 text-indigo-700 border-indigo-200",
    "bg-rose-50 text-rose-700 border-rose-200",
    "bg-emerald-50 text-emerald-700 border-emerald-200",
    "bg-amber-50 text-amber-700 border-amber-200",
    "bg-purple-50 text-purple-700 border-purple-200",
    "bg-cyan-50 text-cyan-700 border-cyan-200",
  ];
  const colorIndex = tag.length % colors.length;

  return (
    <span
      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${colors[colorIndex]}`}
    >
      #{tag}
    </span>
  );
};

// ===== Subtask Item =====
const SubtaskItem = ({ subtask }) => {
  const isDone = subtask.status === "done" || subtask.status === "completed";

  return (
    <div className="flex items-center gap-3 bg-white rounded-xl px-3.5 py-2.5 border border-slate-200/80 hover:border-blue-300 hover:shadow-sm transition-all">
      <button className="shrink-0">
        {isDone ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
        ) : (
          <Circle className="h-5 w-5 text-slate-300 hover:text-blue-400 transition" />
        )}
      </button>
      <span
        className={`flex-1 text-sm ${isDone ? "line-through text-slate-400" : "text-slate-700"}`}
      >
        {subtask.title}
      </span>
      <StatusBadge status={subtask.status} />
    </div>
  );
};

// ===== Progress Bar =====
const ProgressBar = ({ progress, subtasks = [] }) => {
  const completed = subtasks.filter(
    (st) => st.status === "done" || st.status === "completed",
  ).length;
  const total = subtasks.length;

  const getColor = () => {
    if (progress === 100) return "bg-emerald-500";
    if (progress >= 70) return "bg-blue-500";
    if (progress >= 40) return "bg-amber-500";
    return "bg-slate-400";
  };

  return (
    <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200/60">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-sm font-medium text-slate-600 flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-blue-500" />
          Progress
        </span>
        <span className="text-sm font-semibold text-slate-700 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-sm">
          {completed}/{total} • {progress}%
        </span>
      </div>
      <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden shadow-inner">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${getColor()}`}
          style={{ width: `${Math.min(progress, 100)}%` }}
        />
      </div>
    </div>
  );
};

// ===== Status Indicator =====
const StatusIndicator = ({ status }) => {
  const isCompleted = status === "done" || status === "completed";

  return (
    <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200/60">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {isCompleted ? (
            <div className="bg-emerald-100 p-2 rounded-xl">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </div>
          ) : (
            <div className="bg-blue-100 p-2 rounded-xl">
              <Circle className="h-5 w-5 text-blue-600" />
            </div>
          )}
          <div>
            <p className="text-sm font-medium text-slate-700">
              {isCompleted ? "Completed" : "In Progress"}
            </p>
            <p className="text-xs text-slate-400">
              {isCompleted ? "This subtask is done" : "This subtask is active"}
            </p>
          </div>
        </div>
        <StatusBadge status={status} />
      </div>
    </div>
  );
};

// ==================== MAIN COMPONENT ====================
const TaskViewModal = ({
  isOpen,
  onClose,
  task,
  isSubTask = false,
  onEdit,
  onChecklist,
  onDelete = undefined,
  listId = undefined,
}) => {
  const label = isSubTask ? "Subtask" : "Task";

  // Subtasks list their own attachments; tasks fetch them live.
  const { data: attachmentsData, refetch: refetchAttachments } =
    useGetTaskAttachmentsQuery(
      { listId, taskId: task?._id },
      { skip: isSubTask || !task?._id || !listId },
    );

  const liveAttachments = attachmentsData?.data || attachmentsData || [];

  if (!isOpen || !task) return null;

  // ===== Computed Values =====
  const subTasks = task.subTasks || [];
  const completedSubtasks = subTasks.filter(
    (st) => st.status === "done" || st.status === "completed",
  ).length;
  const progress =
    subTasks.length > 0
      ? Math.round((completedSubtasks / subTasks.length) * 100)
      : task.status === "done"
        ? 100
        : 0;

  const assignees = task.assignedTo || [];
  const hasAssignees = assignees.length > 0;
  const daysUntilDue = getDaysUntilDue(task.dueDate);
  const isOverdue = daysUntilDue !== null && daysUntilDue < 0;
  const isToday = daysUntilDue === 0;

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      dismissible
      className="sm:max-w-3xl"
      title={task.title}
      icon={<FileText className="h-5 w-5" />}
      meta={
        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
          <StatusBadge status={task.status} />
          <PriorityBadge priority={task.priority} />

          {task.dueDate && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                isOverdue
                  ? "bg-red-100 text-red-700"
                  : isToday
                    ? "bg-amber-100 text-amber-700"
                    : "bg-slate-100 text-slate-600"
              }`}
            >
              <Calendar className="w-3 h-3" />
              {isOverdue
                ? `${Math.abs(daysUntilDue)}d overdue`
                : isToday
                  ? "Due today"
                  : `${daysUntilDue}d left`}
            </span>
          )}
        </div>
      }
      actions={
        <>
          {onEdit && (
            <button
              onClick={onEdit}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-muted hover:text-amber-600"
              aria-label={`Edit ${label}`}
            >
              <Edit2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          )}

          {onChecklist && (isSubTask || subTasks.length > 0) && (
            <button
              onClick={onChecklist}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-muted hover:text-indigo-600"
              aria-label="View Checklist"
            >
              <ListChecks className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          )}

          {onDelete && (
            <button
              onClick={onDelete}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600"
              aria-label={`Delete ${label}`}
            >
              <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          )}
        </>
      }
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              <span>Created {formatRelativeTime(task.createdAt)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={onClose}
              className="h-10 rounded-2xl bg-blue-600 px-4 font-medium text-white hover:bg-blue-700 transition-all shadow-md hover:shadow-lg active:scale-[0.98] sm:h-11 sm:rounded-lg sm:px-6"
            >
              Done
            </button>
          </div>
        </div>
      }
    >
      <div className="grid gap-3.5 sm:gap-4">
        {task.description ? (
          <div className="bg-gradient-to-br from-slate-50 to-white rounded-2xl p-4 sm:p-5 border border-slate-200/60">
            <h4 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-2">
              <FileText className="h-3.5 w-3.5" />
              Description
            </h4>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {task.description}
            </p>
          </div>
        ) : (
          <div className="text-center py-6 text-sm text-slate-400 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
            <FileText className="h-5 w-5 mx-auto mb-1 text-slate-300" />
            No description provided
          </div>
        )}

        {isSubTask && <StatusIndicator status={task.status} />}

        {subTasks.length > 0 && (
          <ProgressBar progress={progress} subtasks={subTasks} />
        )}

        {subTasks.length > 0 && (
          <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200/60">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <ListChecks className="h-3.5 w-3.5" />
                Subtasks ({subTasks.length})
              </h4>
              <button className="text-xs text-blue-600 hover:text-blue-700 font-medium">
                View All
              </button>
            </div>
            <div className="space-y-2">
              {subTasks.slice(0, 5).map((sub, index) => (
                <SubtaskItem key={sub._id || index} subtask={sub} />
              ))}
              {subTasks.length > 5 && (
                <button className="w-full text-center text-sm text-blue-600 hover:text-blue-700 font-medium py-2">
                  + {subTasks.length - 5} more subtasks
                </button>
              )}
            </div>
          </div>
        )}

        <div className="bg-gradient-to-br from-slate-50 to-white rounded-2xl p-4 sm:p-5 border border-slate-200/60">
          <h4 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <CalendarDays className="h-3.5 w-3.5" />
            Details
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0">
            <div>
              <InfoRow
                icon={Calendar}
                label="Start Date"
                value={task.startDate ? formatDate(task.startDate) : "—"}
              />
              <InfoRow
                icon={Calendar}
                label="Due Date"
                highlight={isOverdue}
              >
                <div className="flex items-center gap-2 mt-0.5">
                  <span
                    className={`text-sm font-medium ${isOverdue ? "text-red-600" : isToday ? "text-amber-600" : "text-slate-700"}`}
                  >
                    {task.dueDate ? formatDate(task.dueDate) : "—"}
                  </span>
                  {isOverdue && (
                    <span className="text-[10px] font-semibold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                      Overdue
                    </span>
                  )}
                  {isToday && (
                    <span className="text-[10px] font-semibold text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full">
                      Today
                    </span>
                  )}
                </div>
              </InfoRow>
            </div>

            <div>
              <InfoRow icon={Users} label="Assignees">
                {hasAssignees ? (
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    {assignees.slice(0, 3).map((user, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-full border border-slate-200 shadow-sm"
                      >
                        <AssigneeAvatar user={user} size="sm" />
                        <span className="text-xs font-medium text-slate-700">
                          {user.fullName || "Unknown"}
                        </span>
                      </div>
                    ))}
                    {assignees.length > 3 && (
                      <span className="text-xs font-medium text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
                        +{assignees.length - 3} more
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400">No assignees</p>
                )}
              </InfoRow>

              <InfoRow icon={UserCircle} label="Created By">
                <div className="flex items-center gap-2 mt-0.5">
                  <AssigneeAvatar user={task.createdBy} size="sm" />
                  <span className="text-sm font-medium text-slate-700">
                    {task.createdBy?.fullName || "Unknown"}
                  </span>
                </div>
              </InfoRow>
            </div>
          </div>

          {task.tags && task.tags.length > 0 && (
            <div className="mt-2 pt-2 border-t border-slate-200/60">
              <InfoRow icon={Tag} label="Tags">
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {task.tags.map((tag, idx) => (
                    <TagItem key={idx} tag={tag} />
                  ))}
                </div>
              </InfoRow>
            </div>
          )}

          {!isSubTask && (
            <div className="mt-3 pt-3 border-t border-slate-200/60">
              <AttachmentSection
                listId={listId}
                taskId={task._id}
                attachments={liveAttachments}
                canUpload={true}
                canDelete={true}
                refetch={refetchAttachments}
              />
            </div>
          )}

          {/* Attachments - Full Width */}
          {isSubTask && task.attachments?.length > 0 && (
            <div className="mt-2 pt-2 border-t border-slate-200/60">
              <InfoRow icon={Paperclip} label="Attachments">
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {task.attachments.map((att, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white border border-slate-200 shadow-sm"
                    >
                      <Paperclip className="h-3 w-3 text-slate-400" />
                      {att.name || `File ${idx + 1}`}
                    </span>
                  ))}
                </div>
              </InfoRow>
            </div>
          )}

          {task.comments && task.comments.length > 0 && (
            <div className="mt-2 pt-2 border-t border-slate-200/60">
              <InfoRow icon={MessageCircle} label="Comments">
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-sm font-medium text-slate-700">
                    {task.comments.length}{" "}
                    {task.comments.length === 1 ? "comment" : "comments"}
                  </span>
                  <button className="text-xs text-blue-600 hover:text-blue-700 font-medium">
                    View all
                  </button>
                </div>
              </InfoRow>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default TaskViewModal;
