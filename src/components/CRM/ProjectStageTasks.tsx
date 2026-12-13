import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Eye,
  ListChecks,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  AlertCircle,
  X,
  Flag,
  Lock,
  MoreHorizontal,
  SlidersHorizontal,
  Calendar,
  ListTree,
  Circle,
  CheckCircle2,
  CornerDownRight,
} from "@/components/icons";
import PortalCard from "@/components/portal/PortalCard";
import {
  useGetAllTasksQuery,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useArchiveTaskMutation,
  useUnarchiveTaskMutation,
} from "@/rtk/Tasks/tasksApi";
import { useDeleteSubTaskMutation } from "@/rtk/Tasks/subTasksApi";
import { hasPermission, resolveEffectiveListRole } from "@/lib/permissions";
import { useToast } from "@/hooks/use-toast";
import AddTaskModal from "@/components/Tasks/CreateModels/AddTaskModal";
import AddSubTaskModal from "@/components/Tasks/CreateModels/AddSubTaskModal";
import TaskDetailsModal from "@/components/Tasks/DetailsModels/TaskDetailsModal";
import TaskChecklistModal from "@/components/Tasks/DetailsModels/TaskChecklistModal";
import type { TaskStatus } from "@/components/Tasks/StatusDropdown";
import GlobalTaskTimer from "@/components/Tasks/GlobalTaskTimer";
import {
  getId,
  relationName,
  stageDate,
  overdueDate,
} from "./ProjectExecution";
import type { Translate } from "./ProjectExecution";

export type StageContext = { workspace: any; folder: any; list: any };
type EntitySelection = {
  id: string;
  parentId?: string;
  mode: "view" | "edit" | "checklist";
};
const button =
  "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-label font-medium text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50 disabled:cursor-not-allowed";
const iconButton =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:opacity-50";
const statusOptions: Record<string, [string, string]> = {
  todo: ["To do", "للعمل"],
  in_progress: ["In progress", "قيد التنفيذ"],
  review: ["Review", "مراجعة"],
  pending: ["Pending", "معلقة"],
  on_hold: ["On hold", "متوقفة"],
  done: ["Done", "مكتملة"],
  cancelled: ["Cancelled", "ملغاة"],
};
const array = (v: any): any[] => (Array.isArray(v) ? v : []);
const terminal = (t: any) => ["done", "cancelled"].includes(t.status);
const isLate = (t: any) => !terminal(t) && overdueDate(t.dueDate);
const requiresAttention = (task: any) =>
  array(task.subTasks).some(isLate) ||
  (!terminal(task) &&
    (isLate(task) || ["review", "blocked", "on_hold"].includes(task.status)));

export default function ProjectStageTasks({
  context,
  locked,
  tr,
  locale,
  refreshVersion = 0,
  onTasksChanged,
  onBusyChange,
}: {
  context: StageContext;
  locked: boolean;
  tr: Translate;
  locale: string;
  refreshVersion?: number;
  onTasksChanged?: () => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const { workspace, folder, list } = context;
  const listId = getId(list);
  const { toast } = useToast();
  const role = resolveEffectiveListRole({
    workspaceRole: workspace.role || workspace.workspaceRole,
    folderRole: folder.role || folder.folderRole,
    listRole: list.role || list.listRole,
  });
  const permissions = {
    canCreateTask: !locked && hasPermission(role, "create:task"),
    canUpdateTask: !locked && hasPermission(role, "update:task"),
    canDeleteTask: !locked && hasPermission(role, "delete:task"),
    canManageMembers: !locked && hasPermission(role, "manage:members"),
    canUpdateDates: !locked && ["owner", "manager"].includes(role),
  };
  const [archived, setArchived] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [scope, setScope] = useState("all");
  const [priority, setPriority] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [sort, setSort] = useState("attention");
  const [showFilters, setShowFilters] = useState(false);
  const [openActions, setOpenActions] = useState<string | null>(null);
  const busyRef = useRef(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [selection, setSelection] = useState<EntitySelection | null>(null);
  const [create, setCreate] = useState<{ parentId?: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{
    task: any;
    parentId?: string;
  } | null>(null);
  const editing = Boolean(busy || create || confirm || selection);
  useEffect(() => {
    onBusyChange?.(editing);
    return () => onBusyChange?.(false);
  }, [editing, onBusyChange]);
  // Query only the selected stage's authorized List. currentData prevents cross-list flashes.
  const query = useGetAllTasksQuery(
    { listId, includeArchived: archived },
    {
      skip: !listId,
      refetchOnFocus: true,
      refetchOnReconnect: true,
      refetchOnMountOrArgChange: true,
    },
  );
  const lastRefresh = useRef(refreshVersion);
  useEffect(() => {
    if (lastRefresh.current !== refreshVersion) {
      lastRefresh.current = refreshVersion;
      if (listId) void query.refetch();
    }
  }, [refreshVersion, listId, query.refetch]);
  const response: any = query.currentData;
  const raw = Array.isArray(response?.data)
    ? response.data
    : Array.isArray(response)
      ? response
      : null;
  const tasks = useMemo(
    () => array(raw).filter((t) => Boolean(t.isArchived) === archived),
    [raw, archived],
  );
  const [updateTask] = useUpdateTaskMutation();
  const [deleteTask] = useDeleteTaskMutation();
  const [deleteSubTask] = useDeleteSubTaskMutation();
  const [archiveTask] = useArchiveTaskMutation();
  const [unarchiveTask] = useUnarchiveTaskMutation();
  const refresh = async () => {
    try {
      if (listId) await query.refetch();
    } finally {
      onTasksChanged?.();
    }
  };
  const close = () => {
    setSelection(null);
    void refresh();
  };
  const closeCreate = () => {
    setCreate(null);
    void refresh();
  };
  const mutate = async (id: string, fn: () => Promise<unknown>) => {
    if (busyRef.current || locked) return;
    busyRef.current = true;
    setBusy(id);
    try {
      await fn();
      onTasksChanged?.();
      try {
        const result = await query.refetch();
        if (result.error) throw result.error;
        toast({ title: tr("common.updated", "Updated", "تم التحديث") });
      } catch {
        toast({
          title: tr(
            "tasks.savedRefreshFailed",
            "Saved, but refresh failed",
            "تم الحفظ ولكن تعذر تحديث المهام",
          ),
          variant: "destructive",
        });
      }
    } catch (e: any) {
      toast({
        title: tr("common.error", "Operation failed", "تعذّر تنفيذ العملية"),
        description: e?.data?.message || e?.message,
        variant: "destructive",
      });
    } finally {
      busyRef.current = false;
      setBusy(null);
    }
  };
  const find = (id: string, parentId?: string) =>
    parentId
      ? array(tasks.find((t) => t._id === parentId)?.subTasks).find(
          (t) => t._id === id,
        )
      : tasks.find((t) => t._id === id);
  const entity = selection ? find(selection.id, selection.parentId) : null;
  const parent = create?.parentId
    ? tasks.find((t) => t._id === create.parentId)
    : null;
  const keyword = search.trim().toLowerCase();
  const matchesSearch = (t: any) =>
    !keyword ||
    [t.title, t.description, ...array(t.assignedTo).map(relationName)]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(keyword);
  const matchesScope = (t: any, value: string) => {
    switch (value) {
      case "attention":
        return requiresAttention(t);
      case "open":
        return !terminal(t);
      case "overdue":
        return isLate(t);
      case "review":
        return t.status === "review";
      case "overdue_subtasks":
        return array(t.subTasks).some(isLate);
      case "done":
        return t.status === "done";
      case "unassigned":
        return !terminal(t) && !array(t.assignedTo).length;
      default:
        return true;
    }
  };
  const priorityRank: Record<string, number> = {
    urgent: 0,
    high: 1,
    medium: 2,
    low: 3,
  };
  const dateRank = (t: any) => {
    const date = t.dueDate ? Date.parse(t.dueDate) : NaN;
    return Number.isFinite(date) ? date : Number.MAX_SAFE_INTEGER;
  };
  const namedAssignees = Array.from(
    new Map<string, string>(
      tasks.flatMap((t) =>
        array(t.assignedTo)
          .map((u) => [getId(u), relationName(u)] as [string, string])
          .filter(([id, name]) => Boolean(id && name)),
      ),
    ).entries(),
  ).sort((a, b) => a[1].localeCompare(b[1], locale));
  const filtered = tasks
    .filter(
      (t) =>
        matchesScope(t, scope) &&
        (status === "all" || status === t.status) &&
        (priority === "all" || priority === t.priority) &&
        (assignee === "all" ||
          array(t.assignedTo).some((u) => getId(u) === assignee)) &&
        (matchesSearch(t) || array(t.subTasks).some(matchesSearch)),
    )
    .sort((a, b) => {
      if (sort === "name")
        return String(a.title || "").localeCompare(
          String(b.title || ""),
          locale,
        );
      if (sort === "attention") {
        const rank = (t: any) =>
          terminal(t) && !array(t.subTasks).some(isLate)
            ? 3
            : isLate(t) || array(t.subTasks).some(isLate)
              ? 0
              : ["review", "blocked", "on_hold"].includes(t.status)
                ? 1
                : 2;
        const difference =
          rank(a) - rank(b) ||
          (priorityRank[a.priority] ?? 4) - (priorityRank[b.priority] ?? 4);
        if (difference) return difference;
      }
      return dateRank(a) - dateRank(b);
    });
  const scopes = [
    {
      id: "all",
      label: tr("tasks.loadedTopLevel", "Loaded tasks", "المهام المحمّلة"),
      color: "text-slate-800",
    },
    {
      id: "open",
      label: tr("tasks.open", "Open", "مفتوحة"),
      color: "text-blue-700",
    },
    {
      id: "review",
      label: tr("tasks.status.review", "Review", "مراجعة"),
      color: "text-violet-700",
    },
    {
      id: "overdue",
      label: tr("projects.stats.overdue", "Overdue", "متأخرة"),
      color: "text-rose-700",
    },
    {
      id: "done",
      label: tr("tasks.done", "Done", "مكتملة"),
      color: "text-emerald-700",
    },
    {
      id: "unassigned",
      label: tr("tasks.unassigned", "Unassigned", "غير مسندة"),
      color: "text-amber-700",
    },
  ].map((item) => ({
    ...item,
    count: tasks.filter((t) => matchesScope(t, item.id)).length,
  }));
  const clearFilters = () => {
    setOpenActions(null);
    setSort("attention");
    setSearch("");
    setStatus("all");
    setPriority("all");
    setAssignee("all");
    setScope("all");
  };
  const advancedCount =
    Number(status !== "all") +
    Number(priority !== "all") +
    Number(assignee !== "all") +
    Number(sort !== "attention");
  const hasFilters = Boolean(
    keyword ||
    status !== "all" ||
    priority !== "all" ||
    assignee !== "all" ||
    scope !== "all" ||
    sort !== "attention",
  );
  const chooseArchive = (next: boolean) => {
    if (next === archived || busyRef.current) return;
    setArchived(next);
    clearFilters();
    setExpanded({});
    setShowFilters(false);
    setSelection(null);
    setCreate(null);
    setConfirm(null);
  };
  const expandedTask = (t: any) =>
    Boolean(
      expanded[t._id] ?? (keyword && array(t.subTasks).some(matchesSearch)),
    );
  const priorityLabels: Record<string, [string, string]> = {
    low: ["Low", "منخفضة"],
    medium: ["Medium", "متوسطة"],
    high: ["High", "عالية"],
    urgent: ["Urgent", "عاجلة"],
  };
  const priorityLabel = (value: string) =>
    tr(
      `tasks.priority.${value}`,
      ...(priorityLabels[value] || ([value, value] as [string, string])),
    );
  const taskMap = Object.fromEntries(
    tasks.flatMap((t) => [
      [t._id, t.title],
      ...array(t.subTasks).map((s) => [s._id, s.title]),
    ]),
  );
  const taskLink = `/tasks?${new URLSearchParams({ type: "list", workspaceId: getId(workspace), folderId: getId(folder), listId }).toString()}`;
  const labelStatus = (v: string) => {
    const names =
      statusOptions[v] || (v === "blocked" ? ["Blocked", "متعطلة"] : [v, v]);
    return tr(`tasks.status.${v}`, names[0], names[1]);
  };
  const action = (
    task: any,
    parentId: string | undefined,
    mode: EntitySelection["mode"],
  ) => {
    setOpenActions(null);
    setSelection({ id: task._id, parentId, mode });
  };

  const control =
    "h-9 w-full min-w-0 rounded-md border border-slate-200 bg-white px-2.5 text-label text-slate-700 outline-none focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-100";
  const statusTone: Record<string, string> = {
    todo: "bg-slate-100 text-slate-700",
    in_progress: "bg-blue-50 text-blue-700",
    review: "bg-amber-50 text-amber-800",
    pending: "bg-yellow-50 text-yellow-800",
    on_hold: "bg-purple-50 text-purple-700",
    done: "bg-emerald-50 text-emerald-700",
    cancelled: "bg-rose-50 text-rose-700",
    blocked: "bg-rose-50 text-rose-700",
  };
  const priorityTone: Record<string, string> = {
    urgent: "text-rose-700",
    high: "text-orange-700",
    medium: "text-slate-600",
    low: "text-slate-500",
  };
  const canShowTasks = raw !== null && !query.isError;
  const hasSubtasks = filtered.some((task) => array(task.subTasks).length);
  const allExpanded =
    hasSubtasks &&
    filtered.filter((task) => array(task.subTasks).length).every(expandedTask);

  const selectScope = (value: string) => {
    setScope(value);
    setStatus("all");
    setOpenActions(null);
    setExpanded(
      value === "overdue_subtasks" || value === "attention"
        ? Object.fromEntries(
            tasks
              .filter((task) => array(task.subTasks).some(isLate))
              .map((task) => [task._id, true]),
          )
        : {},
    );
  };

  const doneCount = tasks.filter((task) => task.status === "done").length;
  const attentionCount = tasks.filter(requiresAttention).length;
  const scopeOptions = [
    ...scopes.map((item) => ({
      ...item,
      label:
        item.id === "all"
          ? tr("tasks.allTasks", "All tasks", "كل المهام")
          : item.label,
    })),
    {
      id: "attention",
      label: tr("tasks.group.attention", "Needs attention", "تحتاج متابعة"),
      count: attentionCount,
      color: "text-rose-700",
    },
    {
      id: "overdue_subtasks",
      label: tr(
        "tasks.overdueSubtasks",
        "Overdue subtasks",
        "مهام فرعية متأخرة",
      ),
      count: tasks.filter((task) => array(task.subTasks).some(isLate)).length,
      color: "text-rose-700",
    },
  ];
  useEffect(() => {
    setOpenActions(null);
  }, [listId, scope, search, status, priority, assignee, sort]);

  const renderRow = (task: any, parentId?: string) => {
    const sub = Boolean(parentId);
    const subs = array(task.subTasks);
    const readonly = archived || Boolean(task.isArchived) || locked;
    const late = isLate(task);
    const lateSubs = subs.filter(isLate).length;
    const completedSubs = subs.filter((item) => item.status === "done").length;
    const members = array(task.assignedTo);
    const names = members.map(relationName).filter(Boolean);
    const memberLabel =
      names.length === members.length && names.length
        ? names.join(", ")
        : members.length
          ? `${members.length} ${tr("tasks.assignees", "assignees", "مكلفين")}`
          : tr("tasks.unassigned", "Unassigned", "غير مسندة");
    const rowKey = `${parentId || "task"}-${task._id}`;
    const actionsOpen = openActions === rowKey;
    const canChangeStatus =
      !sub &&
      !readonly &&
      permissions.canUpdateTask &&
      Object.prototype.hasOwnProperty.call(statusOptions, task.status);
    const tone = statusTone[task.status] || "bg-slate-100 text-slate-600";

    // Keep every existing action, but expose it only on demand.
    const actions = [
      {
        label: tr("tasks.details", "Details", "التفاصيل"),
        Icon: Eye,
        run: () => action(task, parentId, "view"),
      },
      ...(!readonly && permissions.canUpdateTask
        ? [
            {
              label: tr("common.edit", "Edit", "تعديل"),
              Icon: Pencil,
              run: () => action(task, parentId, "edit"),
            },
            ...(!sub && permissions.canCreateTask
              ? [
                  {
                    label: tr(
                      "tasks.newSubTask",
                      "Add subtask",
                      "إضافة مهمة فرعية",
                    ),
                    Icon: Plus,
                    run: () => setCreate({ parentId: task._id }),
                  },
                ]
              : []),
          ]
        : []),
      {
        label: tr("tasks.checklist", "Checklist", "قائمة التحقق"),
        Icon: ListChecks,
        run: () => action(task, parentId, "checklist"),
      },
      ...(!locked && !sub && permissions.canUpdateTask
        ? archived || task.isArchived
          ? [
              {
                label: tr("tasks.restore", "Restore", "استعادة"),
                Icon: ArchiveRestore,
                run: () =>
                  void mutate(task._id, () =>
                    unarchiveTask({ listId, taskId: task._id }).unwrap(),
                  ),
              },
            ]
          : terminal(task)
            ? [
                {
                  label: tr("tasks.archive", "Archive", "أرشفة"),
                  Icon: Archive,
                  run: () =>
                    void mutate(task._id, () =>
                      archiveTask({ listId, taskId: task._id }).unwrap(),
                    ),
                },
              ]
            : []
        : []),
      ...(!readonly && permissions.canDeleteTask
        ? [
            {
              label: tr("common.delete", "Delete", "حذف"),
              Icon: Trash2,
              run: () => setConfirm({ task, parentId }),
              danger: true,
            },
          ]
        : []),
    ];

    const person = (
      <span
        className={`flex min-w-0 items-center gap-1.5 ${members.length ? "text-slate-600" : "text-slate-400"}`}
        title={memberLabel}
        aria-label={`${tr("tasks.assignees", "Assignees", "المكلفون")}: ${memberLabel}`}
      >
        <span
          aria-hidden="true"
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-caption font-semibold ${members.length ? "bg-blue-100/80 text-blue-700" : "bg-slate-100 text-slate-400"}`}
        >
          {names[0] ? (
            names[0]
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((part: string) => Array.from(part)[0])
              .join("")
              .toLocaleUpperCase()
          ) : (
            <Users className="h-3 w-3" />
          )}
        </span>
        <span className="min-w-0 truncate text-label" dir="auto">
          {names.length && names.length === members.length
            ? names[0]
            : memberLabel}
        </span>
        {names.length === members.length && names.length > 1 && (
          <span className="shrink-0 text-caption font-medium text-slate-500">
            +{names.length - 1}
          </span>
        )}
      </span>
    );

    return (
      <div
        key={task._id}
        className={
          sub ? "border-t border-slate-100 bg-slate-50/80" : "bg-white"
        }
      >
        <div
          className={`stage-task-row relative grid min-w-0 items-center px-3 py-2 transition-colors ${sub ? "" : "hover:bg-slate-50/80"}`}
        >
          {late && (
            <span
              aria-hidden="true"
              className="absolute inset-y-2 start-0 w-[3px] rounded-e-full bg-rose-500"
            />
          )}
          {/* Identity — reserve as much space as possible for the task title. */}
          <div
            className={`stage-task-name flex min-w-0 items-start gap-1.5 ${sub ? "ps-3" : ""}`}
          >
            {sub ? (
              <span className="flex h-7 w-6 shrink-0 items-center justify-center text-slate-400">
                <CornerDownRight
                  className="h-3.5 w-3.5 rtl:-scale-x-100"
                  aria-hidden="true"
                />
              </span>
            ) : subs.length ? (
              <button
                type="button"
                className="flex h-7 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-300"
                aria-label={tr("tasks.subtasks", "Subtasks", "المهام الفرعية")}
                aria-expanded={expandedTask(task)}
                onClick={() =>
                  setExpanded((prev) => ({
                    ...prev,
                    [task._id]: !expandedTask(task),
                  }))
                }
              >
                {expandedTask(task) ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                )}
              </button>
            ) : (
              <span
                className="flex h-7 w-6 shrink-0 items-center justify-center"
                aria-hidden="true"
              >
                {task.status === "done" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-slate-300" />
                )}
              </span>
            )}
            <div className="min-w-0 flex-1 py-0.5">
              <button
                type="button"
                title={task.title}
                onClick={() => action(task, parentId, "view")}
                className={`block max-w-full text-start text-body leading-5 [overflow-wrap:anywhere] hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 ${sub ? "font-medium text-slate-700" : "font-semibold text-slate-900"}`}
              >
                {task.title || "—"}
              </button>
              <div className="stage-task-meta mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-caption leading-4 text-slate-500">
                <span
                  className="stage-task-inline-person inline-flex min-w-0 max-w-full items-center gap-1 text-slate-500"
                  title={memberLabel}
                >
                  <Users className="h-3 w-3 shrink-0" />
                  <span className="min-w-0 [overflow-wrap:anywhere]" dir="auto">
                    {memberLabel}
                  </span>
                </span>
                {task.priority && (
                  <span
                    className={`inline-flex items-center gap-1 ${priorityTone[task.priority] || "text-slate-500"}`}
                    title={tr("tasks.priority", "Priority", "الأولوية")}
                  >
                    <Flag className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {priorityLabel(task.priority)}
                  </span>
                )}
                {!sub && subs.length > 0 && (
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <ListTree className="h-3 w-3 shrink-0" />
                    <bdi dir="ltr">
                      {completedSubs}/{subs.length}
                    </bdi>{" "}
                    {tr("tasks.subtasks", "subtasks", "مهام فرعية")}
                  </span>
                )}
                {!sub && lateSubs > 0 && (
                  <span className="inline-flex items-center gap-1 font-medium text-rose-600">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    {lateSubs}{" "}
                    {tr(
                      "tasks.overdueSubtasks",
                      "overdue subtasks",
                      "مهام فرعية متأخرة",
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Assignee is an independent column only when enough space is available. */}
          <div className="stage-task-person hidden min-w-0">{person}</div>

          {/* Status remains directly editable for authorized parent tasks. */}
          <div className="stage-task-status min-w-0">
            {canChangeStatus ? (
              <div
                className={`relative inline-flex max-w-full items-center rounded-md ${tone}`}
              >
                <span
                  className="pointer-events-none absolute start-2 h-1.5 w-1.5 rounded-full bg-current"
                  aria-hidden="true"
                />
                <select
                  aria-label={`${tr("tasks.status", "Status", "الحالة")}: ${task.title || ""}`}
                  value={task.status}
                  disabled={Boolean(busy)}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value !== task.status)
                      void mutate(task._id, () =>
                        updateTask({
                          listId,
                          id: task._id,
                          data: { status: value as TaskStatus },
                        }).unwrap(),
                      );
                  }}
                  className="stage-task-status-select h-8 w-full min-w-0 appearance-none truncate rounded-md bg-transparent ps-5 pe-6 text-label font-medium outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:opacity-60"
                >
                  {Object.keys(statusOptions).map((value) => (
                    <option
                      key={value}
                      value={value}
                      className="bg-white text-slate-700"
                    >
                      {labelStatus(value)}
                    </option>
                  ))}
                </select>
                {busy === task._id ? (
                  <Loader2 className="pointer-events-none absolute end-2 h-3 w-3 animate-spin" />
                ) : (
                  <ChevronDown className="pointer-events-none absolute end-2 h-3 w-3" />
                )}
              </div>
            ) : (
              <span
                className={`inline-flex max-w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-label font-medium ${tone}`}
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
                {labelStatus(task.status || "—")}
              </span>
            )}
          </div>

          {/* Due date: show the actual date, with a visible overdue indicator. */}
          <div className="stage-task-due min-w-0">
            <div
              className={`flex min-w-0 items-center gap-1.5 text-label leading-5 ${late ? "font-medium text-rose-600" : "text-slate-600"}`}
              aria-label={`${tr("projects.fields.deadline", "Due date", "موعد الانتهاء")}: ${stageDate(task.dueDate, locale)}`}
            >
              {late ? (
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              )}
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {stageDate(task.dueDate, locale)}
              </span>
            </div>
            {late && (
              <span className="block ps-5 text-caption leading-4 text-rose-600">
                {tr("projects.stats.overdue", "Overdue", "متأخرة")}
              </span>
            )}
          </div>

          {/* Secondary actions stay out of the reading path. */}
          <div className="stage-task-actions flex items-center justify-end gap-0.5">
            {!readonly && permissions.canUpdateTask && (
              <button
                type="button"
                disabled={Boolean(busy)}
                className={`${iconButton} stage-task-edit`}
                title={tr("common.edit", "Edit", "تعديل")}
                aria-label={`${tr("common.edit", "Edit", "تعديل")}: ${task.title || ""}`}
                onClick={() => action(task, parentId, "edit")}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              aria-label={`${tr("common.actions", "Actions", "الإجراءات")}: ${task.title || ""}`}
              title={tr("common.actions", "Actions", "الإجراءات")}
              aria-expanded={actionsOpen}
              onKeyDown={(event) => {
                if (event.key === "Escape") setOpenActions(null);
              }}
              onClick={() => setOpenActions(actionsOpen ? null : rowKey)}
              className={`${iconButton} ${actionsOpen ? "bg-blue-50 text-blue-700" : ""}`}
            >
              <MoreHorizontal className="h-5 w-5" />
            </button>
          </div>
        </div>
        {/* In-flow disclosure: no clipping, overlays or horizontal scroll. */}
        {actionsOpen && (
          <div
            className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 bg-slate-50 px-3 py-2"
            role="group"
            aria-label={tr("common.actions", "Actions", "الإجراءات")}
            onKeyDown={(event) => {
              if (event.key === "Escape") setOpenActions(null);
            }}
          >
            {actions.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={Boolean(busy)}
                onClick={() => {
                  setOpenActions(null);
                  item.run();
                }}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-label font-medium focus-visible:ring-2 focus-visible:ring-blue-300 disabled:opacity-50 ${"danger" in item && item.danger ? "text-rose-600 hover:bg-rose-100" : "text-slate-700 hover:bg-white hover:text-blue-700"}`}
              >
                <item.Icon className="h-3.5 w-3.5 shrink-0" />
                {item.label}
              </button>
            ))}
            <button
              type="button"
              className={`${iconButton} ms-auto`}
              onClick={() => setOpenActions(null)}
              aria-label={tr("common.close", "Close", "إغلاق")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <PortalCard>
      <div
        className="min-w-0"
        style={{
          containerType: "inline-size",
          containerName: "stage-task-panel",
        }}
      >
        <style>{`
          .stage-task-table .stage-task-row {
            grid-template-columns: minmax(0,1fr) minmax(0,1fr) 32px;
            grid-template-areas: "name name actions" "status due due";
            gap: 6px 8px;
          }
          .stage-task-table .stage-task-name { grid-area: name; }
          .stage-task-table .stage-task-status { grid-area: status; }
          .stage-task-table .stage-task-person { grid-area: person; display: none; }
          .stage-task-table .stage-task-due { grid-area: due; }
          .stage-task-table .stage-task-actions { grid-area: actions; align-self: start; }
          .stage-task-table .stage-task-status-select { width: 134px; max-width: 100%; }
          .stage-task-table .stage-task-edit { display: none; }
          @container stage-task-panel (min-width: 620px) {
            .stage-task-table .stage-task-row, .stage-task-table .stage-task-heading {
              display: grid;
              grid-template-columns: minmax(0,1fr) 132px 112px 32px;
              grid-template-areas: "name status due actions";
              align-items: center;
              gap: 10px;
            }
            .stage-task-table .stage-task-actions { align-self: center; }
          }
          @container stage-task-panel (min-width: 880px) {
            .stage-task-table .stage-task-row, .stage-task-table .stage-task-heading {
              grid-template-columns: minmax(0,1fr) minmax(120px,17%) 134px 124px 64px;
              grid-template-areas: "name person status due actions";
            }
            .stage-task-table .stage-task-person { display: block; }
            .stage-task-table .stage-task-inline-person { display: none; }
            .stage-task-table .stage-task-edit { display: inline-flex; }
            .stage-task-table .stage-task-meta:not(:has(> :not(.stage-task-inline-person))) { display: none; }
          }
        `}</style>

        {/* One compact header, no redundant summary cards or view controls. */}
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-4">
          <div className="flex min-w-0 flex-[1_1_145px] items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <ClipboardList className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="flex flex-wrap items-center gap-2 text-body font-semibold text-slate-900">
                {tr("projects.stageTasks", "Stage tasks", "مهام المرحلة")}
                {canShowTasks && (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-caption font-medium tabular-nums text-slate-600">
                    {tasks.length}
                  </span>
                )}
              </h3>
              <p className="mt-0.5 text-caption leading-4 text-slate-500 [overflow-wrap:anywhere]">
                {list.name}
              </p>
            </div>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-1">
            <Link
              to={taskLink}
              className={iconButton}
              title={tr(
                "projects.openTaskList",
                "Open task list",
                "فتح قائمة المهام",
              )}
              aria-label={tr(
                "projects.openTaskList",
                "Open task list",
                "فتح قائمة المهام",
              )}
            >
              <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" />
            </Link>
            <button
              type="button"
              className={iconButton}
              disabled={query.isFetching || !listId}
              onClick={() => void refresh()}
              title={tr("common.refresh", "Refresh", "تحديث")}
              aria-label={tr("common.refresh", "Refresh", "تحديث")}
            >
              <RefreshCw
                className={`h-4 w-4 ${query.isFetching ? "animate-spin" : ""}`}
              />
            </button>
            {permissions.canCreateTask && !archived && (
              <button
                type="button"
                onClick={() => setCreate({})}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-label font-semibold text-white hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-300"
              >
                <Plus className="h-4 w-4 shrink-0" />
                {tr("tasks.newTask", "New task", "مهمة جديدة")}
              </button>
            )}
          </div>
        </div>
        <div className="space-y-2 border-y border-slate-100 bg-slate-50/40 px-3 py-2.5 sm:px-4">
          {(locked || !permissions.canUpdateTask) && (
            <p className="flex items-center gap-1.5 text-label text-slate-500">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              {locked
                ? tr(
                    "projects.readOnly",
                    "Project is read only here.",
                    "المشروع للعرض فقط هنا.",
                  )
                : tr(
                    "tasks.limitedAccess",
                    "Your task editing permissions are limited.",
                    "صلاحيات تعديل المهام لديك محدودة.",
                  )}
            </p>
          )}
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-[1_1_155px]">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setExpanded({});
                  setOpenActions(null);
                }}
                aria-label={tr(
                  "tasks.search",
                  "Search tasks",
                  "البحث في المهام",
                )}
                placeholder={tr(
                  "tasks.search",
                  "Search tasks...",
                  "البحث في المهام...",
                )}
                className={`${control} ps-8`}
              />
            </div>
            <div className="min-w-0 flex-[1_1_130px] max-w-[210px]">
              <select
                value={scope}
                aria-label={tr(
                  "tasks.quickFilters",
                  "Quick task filters",
                  "فلاتر المهام السريعة",
                )}
                onChange={(event) => selectScope(event.target.value)}
                className={control}
              >
                {scopeOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                    {canShowTasks ? ` (${item.count})` : ""}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              aria-expanded={showFilters}
              onClick={() => setShowFilters((prev) => !prev)}
              className={`${button} min-h-9 ${showFilters || advancedCount ? "border-blue-200 bg-blue-50 text-blue-700" : ""}`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
              {tr("tasks.filters", "Filters", "الفلاتر")}
              {advancedCount > 0 && (
                <span className="rounded bg-blue-100 px-1.5 text-caption tabular-nums">
                  {advancedCount}
                </span>
              )}
            </button>
            <button
              type="button"
              disabled={Boolean(busy)}
              aria-pressed={archived}
              onClick={() => chooseArchive(!archived)}
              title={
                archived
                  ? tr("tasks.backToTasks", "Back to tasks", "العودة للمهام")
                  : tr("tasks.archived", "Archived", "المؤرشفة")
              }
              className={`${button} min-h-9 ${archived ? "border-blue-200 bg-blue-50 text-blue-700" : ""}`}
            >
              <Archive className="h-3.5 w-3.5 shrink-0" />
              {archived
                ? tr("tasks.backToTasks", "Back to tasks", "العودة للمهام")
                : tr("tasks.archived", "Archived", "المؤرشفة")}
            </button>
          </div>
          {showFilters && (
            <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,135px),1fr))] gap-2 rounded-md border border-slate-100 bg-slate-50 p-2.5">
              <label className="min-w-0 space-y-1 text-caption text-slate-500">
                <span>{tr("tasks.status", "Status", "الحالة")}</span>
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setScope("all");
                  }}
                  className={control}
                >
                  <option value="all">
                    {tr(
                      "projects.filters.allStatuses",
                      "All statuses",
                      "جميع الحالات",
                    )}
                  </option>
                  {[
                    ...new Set([
                      ...Object.keys(statusOptions),
                      ...tasks.map((task) => task.status).filter(Boolean),
                    ]),
                  ].map((value) => (
                    <option key={value} value={value}>
                      {labelStatus(value)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-0 space-y-1 text-caption text-slate-500">
                <span>{tr("tasks.priority", "Priority", "الأولوية")}</span>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className={control}
                >
                  <option value="all">
                    {tr(
                      "tasks.allPriorities",
                      "All priorities",
                      "جميع الأولويات",
                    )}
                  </option>
                  {Object.keys(priorityLabels).map((value) => (
                    <option key={value} value={value}>
                      {priorityLabel(value)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-0 space-y-1 text-caption text-slate-500">
                <span>{tr("tasks.assignees", "Assignees", "المكلفون")}</span>
                <select
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                  className={control}
                >
                  <option value="all">
                    {tr("tasks.allAssignees", "All assignees", "جميع المكلفين")}
                  </option>
                  {namedAssignees.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-0 space-y-1 text-caption text-slate-500">
                <span>{tr("projects.sort", "Sort", "الترتيب")}</span>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className={control}
                >
                  <option value="attention">
                    {tr(
                      "tasks.sort.attention",
                      "Needs attention",
                      "تحتاج متابعة",
                    )}
                  </option>
                  <option value="due">
                    {tr("tasks.sort.due", "Due date", "موعد الانتهاء")}
                  </option>
                  <option value="name">
                    {tr("projects.sort.name", "Name", "الاسم")}
                  </option>
                </select>
              </label>
            </div>
          )}

          {canShowTasks && (
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-caption text-slate-500">
              <span aria-live="polite">
                <bdi
                  dir="ltr"
                  className="font-semibold tabular-nums text-slate-700"
                >
                  {filtered.length}/{tasks.length}
                </bdi>{" "}
                {tr("tasks.topLevelTasks", "parent tasks", "مهام رئيسية")}
              </span>
              {!archived && (
                <button
                  type="button"
                  onClick={() => selectScope(scope === "done" ? "all" : "done")}
                  aria-pressed={scope === "done"}
                  className="inline-flex items-center gap-1 rounded text-emerald-700 hover:underline focus-visible:ring-2 focus-visible:ring-blue-300"
                >
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  {doneCount} {tr("tasks.done", "Done", "مكتملة")}
                </button>
              )}
              {!archived && attentionCount > 0 && (
                <button
                  type="button"
                  aria-pressed={scope === "attention"}
                  onClick={() =>
                    selectScope(scope === "attention" ? "all" : "attention")
                  }
                  className="inline-flex items-center gap-1 rounded font-medium text-rose-700 hover:underline focus-visible:ring-2 focus-visible:ring-blue-300"
                >
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  {attentionCount}{" "}
                  {tr(
                    "tasks.group.attention",
                    "Need attention",
                    "تحتاج متابعة",
                  )}
                </button>
              )}
              <div className="ms-auto flex flex-wrap items-center gap-2">
                {hasSubtasks && (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded text-slate-600 hover:text-blue-700 focus-visible:ring-2 focus-visible:ring-blue-300"
                    onClick={() =>
                      setExpanded(
                        Object.fromEntries(
                          filtered.map((task) => [task._id, !allExpanded]),
                        ),
                      )
                    }
                  >
                    <ListTree className="h-3.5 w-3.5 shrink-0" />
                    {allExpanded
                      ? tr(
                          "tasks.collapseAll",
                          "Collapse subtasks",
                          "طي المهام الفرعية",
                        )
                      : tr(
                          "tasks.expandAll",
                          "Expand subtasks",
                          "توسيع المهام الفرعية",
                        )}
                  </button>
                )}
                {hasFilters && (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded text-blue-700 hover:underline focus-visible:ring-2 focus-visible:ring-blue-300"
                    onClick={clearFilters}
                  >
                    <X className="h-3.5 w-3.5 shrink-0" />
                    {tr("common.clearFilters", "Clear filters", "مسح الفلاتر")}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
        {/* Results */}
        <div className="min-w-0">
          {query.isError ? (
            <div
              role="alert"
              className="mx-3 mb-3 flex flex-wrap items-center gap-2 rounded-md border border-rose-100 bg-rose-50 p-3 text-label text-rose-700 sm:mx-4"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              {tr(
                "tasks.loadFailed",
                "Unable to load tasks. Check access and try again.",
                "تعذر تحميل المهام. تحقق من الصلاحيات وأعد المحاولة.",
              )}
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => void refresh()}
              >
                {tr("common.retry", "Retry", "إعادة المحاولة")}
              </button>
            </div>
          ) : raw === null ? (
            <div
              role="status"
              className="flex min-h-28 items-center justify-center gap-2 text-label text-slate-500"
            >
              {query.isFetching || query.isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {tr("common.loading", "Loading...", "جار التحميل...")}
                </>
              ) : (
                tr(
                  "tasks.invalidResponse",
                  "Task response unavailable.",
                  "استجابة المهام غير متاحة.",
                )
              )}
            </div>
          ) : (
            <>
              {!filtered.length ? (
                <div className="flex flex-col items-center gap-2 border-t border-slate-100 px-4 py-10 text-center text-label text-slate-500">
                  <ClipboardList className="h-6 w-6 text-slate-400" />
                  <span className="font-medium text-slate-600">
                    {hasFilters
                      ? tr(
                          "tasks.noResults",
                          "No matching tasks",
                          "لا توجد مهام مطابقة",
                        )
                      : archived
                        ? tr(
                            "tasks.noArchived",
                            "No archived tasks",
                            "لا توجد مهام مؤرشفة",
                          )
                        : tr(
                            "tasks.noTasks",
                            "No tasks in this stage yet",
                            "لا توجد مهام في هذه المرحلة بعد",
                          )}
                  </span>
                  {hasFilters ? (
                    <button
                      type="button"
                      className="font-medium text-blue-600 hover:underline"
                      onClick={clearFilters}
                    >
                      {tr(
                        "common.clearFilters",
                        "Clear filters",
                        "مسح الفلاتر",
                      )}
                    </button>
                  ) : permissions.canCreateTask && !archived ? (
                    <button
                      type="button"
                      className={button}
                      onClick={() => setCreate({})}
                    >
                      <Plus className="h-4 w-4" />
                      {tr("tasks.newTask", "New task", "مهمة جديدة")}
                    </button>
                  ) : null}
                </div>
              ) : (
                <div className="stage-task-table min-w-0">
                  <div className="stage-task-heading hidden border-b border-slate-200 bg-slate-50/80 px-3 py-2 text-caption font-medium text-slate-500">
                    <span className="stage-task-name ps-[30px]">
                      {tr("tasks.task", "Task", "المهمة")}
                    </span>
                    <span className="stage-task-person">
                      {tr("tasks.assignees", "Assignees", "المكلفون")}
                    </span>
                    <span className="stage-task-status">
                      {tr("tasks.status", "Status", "الحالة")}
                    </span>
                    <span className="stage-task-due">
                      {tr(
                        "projects.fields.deadline",
                        "Due date",
                        "موعد الانتهاء",
                      )}
                    </span>
                    <span className="stage-task-actions">
                      <span className="sr-only">
                        {tr("common.actions", "Actions", "الإجراءات")}
                      </span>
                    </span>
                  </div>
                  {filtered.map((task) => (
                    <div
                      key={task._id}
                      className="border-b border-slate-100 last:border-0"
                    >
                      {renderRow(task)}
                      {expandedTask(task) &&
                        array(task.subTasks).map((subtask) =>
                          renderRow(subtask, task._id),
                        )}
                    </div>
                  ))}
                </div>
              )}
              {query.isFetching && (
                <div
                  role="status"
                  className="flex items-center gap-2 border-t border-slate-100 px-3 py-2 text-caption text-slate-500"
                >
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  {tr("common.refreshing", "Refreshing…", "جار التحديث…")}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {create &&
        permissions.canCreateTask &&
        !archived &&
        (create.parentId ? (
          parent &&
          permissions.canUpdateTask && (
            <AddSubTaskModal
              isOpen
              onClose={closeCreate}
              taskId={parent._id}
              listId={listId}
              workspaceId={workspace._id}
              refetchTasks={refresh}
            />
          )
        ) : (
          <AddTaskModal
            isOpen
            onClose={closeCreate}
            listId={listId}
            workspaceId={workspace._id}
            allLists={[list]}
          />
        ))}
      {selection && entity && selection.mode !== "checklist" && (
        <TaskDetailsModal
          key={`${selection.mode}-${selection.id}`}
          isOpen
          entity={
            selection.parentId
              ? { ...entity, task: selection.parentId }
              : entity
          }
          entityType={selection.parentId ? "subtask" : "task"}
          mode={
            selection.mode === "edit" &&
            permissions.canUpdateTask &&
            !archived &&
            !entity.isArchived
              ? "edit"
              : "view"
          }
          onClose={close}
          workspace={workspace}
          folderName={folder.name}
          listName={list}
          permissions={
            archived || entity.isArchived
              ? {
                  ...permissions,
                  canCreateTask: false,
                  canManageMembers: false,
                  canUpdateTask: false,
                  canUpdateDates: false,
                  canDeleteTask: false,
                }
              : permissions
          }
          readOnly={
            locked ||
            archived ||
            Boolean(entity.isArchived) ||
            !permissions.canUpdateTask
          }
          refetchTasks={refresh}
        />
      )}
      {selection && entity && selection.mode === "checklist" && (
        <TaskChecklistModal
          isOpen
          onClose={close}
          entityType={selection.parentId ? "subtask" : "task"}
          entityId={selection.id}
          parentTaskId={selection.parentId || null}
          listId={listId}
          canEdit={permissions.canUpdateTask && !archived && !entity.isArchived}
        />
      )}
      {confirm && permissions.canDeleteTask && !archived && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[1001] flex items-center justify-center bg-slate-950/50 p-4"
        >
          <div className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-body font-semibold text-slate-900">
              {tr("tasks.confirmDelete", "Delete task?", "حذف المهمة؟")}
            </h3>
            <p className="break-words text-label text-slate-600">
              {confirm.task.title}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={button}
                disabled={Boolean(busy)}
                onClick={() => setConfirm(null)}
              >
                {tr("common.cancel", "Cancel", "إلغاء")}
              </button>
              <button
                type="button"
                disabled={Boolean(busy)}
                className="rounded-lg bg-rose-600 px-3 py-2 text-label font-semibold text-white disabled:opacity-50"
                onClick={() =>
                  void mutate(confirm.task._id, async () => {
                    if (confirm.parentId)
                      await deleteSubTask({
                        taskId: confirm.parentId,
                        subTaskId: confirm.task._id,
                      }).unwrap();
                    else
                      await deleteTask({
                        listId,
                        taskId: confirm.task._id,
                      }).unwrap();
                    setConfirm(null);
                  })
                }
              >
                {tr("common.delete", "Delete", "حذف")}
              </button>
            </div>
          </div>
        </div>
      )}
      <GlobalTaskTimer tasksMap={taskMap} />
    </PortalCard>
  );
}
