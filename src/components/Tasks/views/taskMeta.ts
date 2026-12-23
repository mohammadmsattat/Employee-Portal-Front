import type { TaskStatus } from "@/components/Tasks/StatusDropdown";

/* Board columns, in working order. Cancelled is shown only on request. */
export const BOARD_STATUSES: TaskStatus[] = [
  "todo",
  "in_progress",
  "review",
  "pending",
  "on_hold",
  "done",
];

export const STATUS_DOT: Record<string, string> = {
  todo: "bg-slate-400",
  in_progress: "bg-blue-500",
  review: "bg-amber-500",
  pending: "bg-yellow-500",
  on_hold: "bg-purple-500",
  done: "bg-emerald-500",
  cancelled: "bg-red-500",
};

// Tasks of a cancelled or closed project are never late or waiting
export const isClosed = (task: any) =>
  task.status === "done" || task.status === "cancelled" || Boolean(task.projectLock);

export const isOverdue = (task: any) => {
  if (!task.dueDate || isClosed(task)) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(task.dueDate) < today;
};

export const isDueToday = (task: any) => {
  if (!task.dueDate || isClosed(task)) return false;
  return new Date(task.dueDate).toDateString() === new Date().toDateString();
};

/** The groups of the phone list, in the order they are shown. */
export const TASK_GROUPS = ["overdue", "today", "later", "done"] as const;
export const taskGroup = (task: any): (typeof TASK_GROUPS)[number] =>
  isClosed(task) ? "done" : isOverdue(task) ? "overdue" : isDueToday(task) ? "today" : "later";

export const countDone = (items: any[] = [], done: (item: any) => boolean) =>
  items.filter(done).length;

export type TaskViewProps = {
  tasks: any[];
  highlightedTaskId?: string | null;
  /** Shows "list · folder" under each title (My tasks). */
  showPlace: boolean;
  permsFor: (task: any) => {
    canCreateTask: boolean;
    canUpdateTask: boolean;
    canDeleteTask: boolean;
    canWork?: boolean;
  };
  onOpen: (task: any) => void;
  onAddSubTask: (task: any) => void;
  onOpenSubTask: (sub: any, task: any) => void;
  onDeleteSubTask: (sub: any, task: any) => void;
  onStatus: (task: any, status: string) => unknown;
  onPriority: (task: any, priority: string) => unknown;
  onArchive: (task: any) => void;
  onUnarchive: (task: any) => void;
  onDelete: (task: any) => void;
};
