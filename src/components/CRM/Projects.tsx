import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  Activity,
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  FolderKanban,
  Info,
  Layers3,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  User,
  X,
} from "lucide-react";

import PortalCard from "@/components/portal/PortalCard";
import { useProjects } from "@/hooks/CRM/useProjects";
import Layout from "@/components/layout/Layout";
import {
  ProjectStageFlow,
  projectClient,
  projectStages,
  relationName,
} from "./ProjectExecution";
import type { ProjectStage, Relation } from "./ProjectExecution";

/* ========================================================================== */
/*                                   TYPES                                    */
/* ========================================================================== */

interface ProjectPerson {
  _id?: string;
  fullName?: string;
  name?: string;
  firstName?: string;
  lastName?: string;
}

interface Project {
  _id: string;
  number?: string;
  title?: string;
  description?: string;
  status?: string;
  clientStatus?: string;

  progress?: number | string | null;

  startDate?: string;
  endDate?: string;
  dueDate?: string;

  createdAt?: string;
  updatedAt?: string;

  expectedDurationDays?: number;
  actualDurationDays?: number;

  contractId?: Relation;
  pipelineId?: Relation;
  ownerId?: Relation;
  stages?: ProjectStage[];
  externalWorkspaceId?: Relation;
  externalFolderId?: Relation;
  actualDeliveryDate?: string;
  closedAt?: string;

  managerId?: ProjectPerson | string | null;

  crmCompanyId?:
    | {
        _id?: string;
        name?: string;
      }
    | string
    | null;
}

type FilterType = "all" | "active" | "attention" | "completed" | "overdue";

type SortType = "priority" | "deadline" | "name";

type CalendarScope = "all" | "selected";
type DeadlineFilter = "all" | "today" | "week" | "overdue";
interface CalendarFocus {
  date: Date;
  projectId: string;
}

type Translate = (key: string, en: string, ar: string) => string;

interface CalendarEvent {
  id: string;
  project: Project;
  date: Date;
  type: "start" | "deadline";
}

/* ========================================================================== */
/*                                 CONSTANTS                                  */
/* ========================================================================== */

const PAGE_SIZE = 5;

const ACTIVE_STATUSES = [
  "new",
  "planning",
  "in_progress",
  "waiting_client",
  "waiting_external",
  "final_review",
];

const COMPLETED_STATUSES = ["delivered", "closed"];

const WAITING_STATUSES = ["waiting_client", "waiting_external"];

const STATUS_STYLES: Record<
  string,
  {
    label: string;
    ar: string;
    bg: string;
    text: string;
    dot: string;
    ring: string;
  }
> = {
  new: {
    label: "New",
    ar: "جديد",
    bg: "bg-slate-100",
    text: "text-slate-600",
    dot: "bg-slate-400",
    ring: "ring-slate-200",
  },

  planning: {
    label: "Planning",
    ar: "التخطيط",
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    dot: "bg-indigo-500",
    ring: "ring-indigo-100",
  },

  in_progress: {
    label: "In Progress",
    ar: "قيد التنفيذ",
    bg: "bg-blue-50",
    text: "text-blue-700",
    dot: "bg-blue-500",
    ring: "ring-blue-100",
  },

  waiting_client: {
    label: "Waiting Client",
    ar: "بانتظار العميل",
    bg: "bg-amber-50",
    text: "text-amber-700",
    dot: "bg-amber-500",
    ring: "ring-amber-100",
  },

  waiting_external: {
    label: "Waiting External",
    ar: "بانتظار جهة خارجية",
    bg: "bg-orange-50",
    text: "text-orange-700",
    dot: "bg-orange-500",
    ring: "ring-orange-100",
  },

  final_review: {
    label: "Final Review",
    ar: "المراجعة النهائية",
    bg: "bg-purple-50",
    text: "text-purple-700",
    dot: "bg-purple-500",
    ring: "ring-purple-100",
  },

  delivered: {
    label: "Delivered",
    ar: "تم التسليم",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    dot: "bg-emerald-500",
    ring: "ring-emerald-100",
  },

  closed: {
    label: "Closed",
    ar: "مغلق",
    bg: "bg-slate-100",
    text: "text-slate-700",
    dot: "bg-slate-500",
    ring: "ring-slate-200",
  },

  cancelled: {
    label: "Cancelled",
    ar: "ملغى",
    bg: "bg-rose-50",
    text: "text-rose-700",
    dot: "bg-rose-500",
    ring: "ring-rose-100",
  },

  unknown: {
    label: "Unknown",
    ar: "غير محدد",
    bg: "bg-slate-100",
    text: "text-slate-500",
    dot: "bg-slate-300",
    ring: "ring-slate-200",
  },
};

/* ========================================================================== */
/*                                  HELPERS                                   */
/* ========================================================================== */

const getStatusStyle = (status?: string) =>
  STATUS_STYLES[status || "unknown"] || STATUS_STYLES.unknown;

const getProgress = (project: Project): number | null => {
  if (
    project.progress === null ||
    project.progress === undefined ||
    project.progress === ""
  ) {
    return null;
  }

  const value = Number(project.progress);

  if (!Number.isFinite(value)) return null;

  return Math.min(100, Math.max(0, value));
};

const isActive = (project: Project) =>
  ACTIVE_STATUSES.includes(project.status || "");

const isCompleted = (project: Project) =>
  COMPLETED_STATUSES.includes(project.status || "");

const isWaiting = (project: Project) =>
  WAITING_STATUSES.includes(project.status || "");

const isCancelled = (project: Project) => project.status === "cancelled";

const getEndDate = (project: Project) => project.dueDate;

const getManagerName = (project: Project) => {
  const manager = project.managerId;

  if (!manager || typeof manager !== "object") {
    return "";
  }

  return (
    manager.fullName ||
    manager.name ||
    [manager.firstName, manager.lastName].filter(Boolean).join(" ")
  );
};

const getClientName = (project: Project) => projectClient(project);

const parseDate = (value?: string | Date | null): Date | null => {
  if (!value) return null;

  if (typeof value === "string") {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);

    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]) - 1;
      const day = Number(match[3]);

      const date = new Date(year, month, day);

      if (
        date.getFullYear() !== year ||
        date.getMonth() !== month ||
        date.getDate() !== day
      ) {
        return null;
      }

      return date;
    }
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

const dateKey = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

const calendarDay = (date: Date) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;

const formatDate = (value?: string | Date | null, locale = "en") => {
  const date = parseDate(value);

  if (!date) return "—";

  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getDaysRemaining = (project: Project, today: Date): number | null => {
  const deadline = parseDate(getEndDate(project));

  if (!deadline) return null;

  return calendarDay(deadline) - calendarDay(today);
};

const isOverdue = (project: Project, today: Date) => {
  const days = getDaysRemaining(project, today);

  return isActive(project) && days !== null && days < 0;
};

const isDueSoon = (project: Project, today: Date) => {
  const days = getDaysRemaining(project, today);

  return isActive(project) && days !== null && days >= 0 && days <= 7;
};

const needsAttention = (project: Project, today: Date) =>
  isOverdue(project, today) ||
  isDueSoon(project, today) ||
  isWaiting(project) ||
  project.status === "final_review";

const getProgressColor = (project: Project) => {
  if (isCancelled(project)) return "bg-slate-400";

  if (isCompleted(project)) return "bg-emerald-500";

  return "bg-blue-600";
};

const getDeadlineInfo = (project: Project, today: Date, tr: Translate) => {
  const days = getDaysRemaining(project, today);

  if (isCompleted(project)) {
    return {
      label: tr("projects.deadline.completed", "Completed", "مكتمل"),
      text: "text-emerald-600",
      bg: "bg-emerald-50",
    };
  }

  if (isCancelled(project)) {
    return {
      label: tr("projects.deadline.cancelled", "Cancelled", "ملغى"),
      text: "text-slate-500",
      bg: "bg-slate-100",
    };
  }

  if (days === null) {
    return {
      label: tr(
        "projects.deadline.noDeadline",
        "No deadline",
        "دون موعد تسليم",
      ),
      text: "text-slate-400",
      bg: "bg-slate-50",
    };
  }

  if (days < 0 && isActive(project)) {
    return {
      label: `${Math.abs(days)} ${tr(
        "projects.deadline.daysOverdue",
        "d overdue",
        "يوم تأخير",
      )}`,
      text: "text-rose-600",
      bg: "bg-rose-50",
    };
  }

  if (days < 0) {
    return {
      label: tr("projects.deadline.passed", "Deadline passed", "انقضى الموعد"),
      text: "text-slate-500",
      bg: "bg-slate-100",
    };
  }

  if (days === 0) {
    return {
      label: tr("projects.deadline.today", "Due today", "التسليم اليوم"),
      text: "text-amber-700",
      bg: "bg-amber-50",
    };
  }

  if (days === 1) {
    return {
      label: tr("projects.deadline.tomorrow", "Due tomorrow", "التسليم غداً"),
      text: "text-amber-700",
      bg: "bg-amber-50",
    };
  }

  return {
    label: `${days} ${tr(
      "projects.deadline.remaining",
      "d remaining",
      "يوم متبقٍ",
    )}`,
    text: days <= 7 ? "text-amber-600" : "text-slate-500",
    bg: days <= 7 ? "bg-amber-50" : "bg-slate-100",
  };
};

const getPriority = (project: Project, today: Date) => {
  if (isOverdue(project, today)) return 0;
  if (isDueSoon(project, today)) return 1;
  if (needsAttention(project, today)) return 2;
  if (isActive(project)) return 3;
  if (isCompleted(project)) return 4;

  return 5;
};

const sortProjects = (projects: Project[], sort: SortType, today: Date) =>
  [...projects].sort((a, b) => {
    if (sort === "name") {
      return (a.title || "").localeCompare(b.title || "");
    }

    if (sort === "priority") {
      const priority = getPriority(a, today) - getPriority(b, today);

      if (priority !== 0) return priority;
    }

    const aDate =
      parseDate(getEndDate(a))?.getTime() ?? Number.MAX_SAFE_INTEGER;

    const bDate =
      parseDate(getEndDate(b))?.getTime() ?? Number.MAX_SAFE_INTEGER;

    return aDate - bDate || (a.title || "").localeCompare(b.title || "");
  });

const matchesFilter = (project: Project, filter: FilterType, today: Date) => {
  switch (filter) {
    case "active":
      return isActive(project);

    case "attention":
      return needsAttention(project, today);

    case "completed":
      return isCompleted(project);

    case "overdue":
      return isOverdue(project, today);

    default:
      return true;
  }
};

const getCalendarEvents = (projects: Project[]): CalendarEvent[] => {
  const events: CalendarEvent[] = [];

  projects.forEach((project) => {
    const start = parseDate(project.startDate);
    const end = parseDate(getEndDate(project));

    if (start) {
      events.push({
        id: `${project._id}-start`,
        project,
        date: start,
        type: "start",
      });
    }

    if (end) {
      events.push({
        id: `${project._id}-deadline`,
        project,
        date: end,
        type: "deadline",
      });
    }
  });

  return events.sort((a, b) => a.date.getTime() - b.date.getTime());
};

/* ========================================================================== */
/*                            SHARED COMPONENTS                               */
/* ========================================================================== */

const CardHeader = ({
  icon,
  title,
  description,
  action,
  iconClass = "bg-blue-50 text-blue-600 ring-blue-100",
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  iconClass?: string;
}) => (
  <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${iconClass}`}
      >
        {icon}
      </div>

      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>

        {description && (
          <p className="mt-0.5 text-xs leading-5 text-slate-500">
            {description}
          </p>
        )}
      </div>
    </div>

    {action}
  </div>
);

const StatusBadge = ({ status, tr }: { status?: string; tr: Translate }) => {
  const style = getStatusStyle(status);

  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium leading-4 ring-1 ring-inset ${style.bg} ${style.text} ${style.ring}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />

      <span>
        {tr(`projects.status.${status || "unknown"}`, style.label, style.ar)}
      </span>
    </span>
  );
};

const ProgressBar = ({
  project,
  large = false,
}: {
  project: Project;
  large?: boolean;
}) => {
  const progress = getProgress(project);

  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center justify-end gap-2">
        <span
          dir="ltr"
          className={`font-semibold tabular-nums text-slate-800 ${
            large ? "text-xl" : "text-xs"
          }`}
        >
          {progress === null ? "—" : `${progress}%`}
        </span>
      </div>

      <div
        role={progress === null ? undefined : "progressbar"}
        aria-label={project.title || "Project progress"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress ?? undefined}
        className={`w-full overflow-hidden rounded-full bg-slate-100 ${
          large ? "h-2" : "h-1.5"
        }`}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${getProgressColor(
            project,
          )}`}
          style={{ width: `${progress ?? 0}%` }}
        />
      </div>
    </div>
  );
};

const DeadlineBadge = ({
  project,
  today,
  tr,
}: {
  project: Project;
  today: Date;
  tr: Translate;
}) => {
  const info = getDeadlineInfo(project, today, tr);

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium ${info.bg} ${info.text}`}
    >
      <Clock className="h-3 w-3 shrink-0" />

      {info.label}
    </span>
  );
};

const EmptyContent = ({
  title,
  description,
  icon,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
}) => (
  <div className="flex flex-col items-center justify-center px-5 py-10 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 text-slate-400 ring-1 ring-slate-100">
      {icon || <FolderKanban className="h-6 w-6" />}
    </div>

    <p className="text-sm font-semibold text-slate-800">{title}</p>

    {description && (
      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
        {description}
      </p>
    )}
  </div>
);

/* ========================================================================== */
/*                            PROJECT FILTER BAR                              */
/* ========================================================================== */

const ProjectStats = ({
  projects,
  filter,
  onChange,
  today,
  tr,
}: {
  projects: Project[];
  filter: FilterType;
  onChange: (value: FilterType) => void;
  today: Date;
  tr: Translate;
}) => {
  const items = [
    {
      key: "all" as const,
      label: tr("projects.filters.all", "All Projects", "جميع المشاريع"),
      value: projects.length,
      icon: FolderKanban,
      color: "text-slate-500",
      countStyle: "bg-slate-100 text-slate-600",
    },
    {
      key: "active" as const,
      label: tr("projects.stats.active", "Active", "النشطة"),
      value: projects.filter(isActive).length,
      icon: Activity,
      color: "text-blue-500",
      countStyle: "bg-blue-50 text-blue-600",
    },
    {
      key: "attention" as const,
      label: tr("projects.stats.attention", "Need Attention", "تحتاج متابعة"),
      value: projects.filter((project) => needsAttention(project, today))
        .length,
      icon: AlertCircle,
      color: "text-amber-500",
      countStyle: "bg-amber-50 text-amber-600",
    },
    {
      key: "overdue" as const,
      label: tr("projects.stats.overdue", "Overdue", "متأخرة"),
      value: projects.filter((project) => isOverdue(project, today)).length,
      icon: Clock,
      color: "text-rose-500",
      countStyle: "bg-rose-50 text-rose-600",
    },
    {
      key: "completed" as const,
      label: tr("projects.stats.completed", "Completed", "مكتملة"),
      value: projects.filter(isCompleted).length,
      icon: CheckCircle2,
      color: "text-emerald-500",
      countStyle: "bg-emerald-50 text-emerald-600",
    },
  ];

  return (
    <div
      role="group"
      aria-label={tr(
        "projects.filterByStatus",
        "Filter projects",
        "تصفية المشاريع",
      )}
      className="min-w-0 rounded-xl border border-slate-200 bg-white px-2 sm:px-3"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-1 sm:gap-x-2">
        {items.map((item) => {
          const Icon = item.icon;
          const isSelected = filter === item.key;

          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(item.key)}
              className={`group relative inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-t-lg border-b-2 px-2.5 py-2.5 text-start transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-300 sm:px-3 lg:px-3.5 ${
                isSelected
                  ? "border-blue-600 bg-blue-50/40 text-blue-700"
                  : "border-transparent text-slate-500 hover:bg-slate-100/60 hover:text-slate-800"
              }`}
            >
              {/* Filter Icon */}

              <Icon
                className={`h-4 w-4 shrink-0 transition-colors duration-200 ${
                  isSelected ? "text-blue-600" : item.color
                }`}
              />

              {/* Filter Label */}

              <span
                className={`whitespace-nowrap text-[11px] leading-5 sm:text-xs lg:text-[13px] ${
                  isSelected ? "font-semibold" : "font-medium"
                }`}
              >
                {item.label}
              </span>

              {/* Project Count */}

              <span
                dir="ltr"
                className={`inline-flex h-[21px] min-w-[22px] shrink-0 items-center justify-center rounded-md px-1.5 text-[10px] font-semibold leading-none tabular-nums transition-colors duration-200 ${
                  isSelected
                    ? "bg-blue-100 text-blue-700"
                    : item.value === 0
                      ? "bg-slate-100 text-slate-400"
                      : item.countStyle
                }`}
              >
                {item.value}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ========================================================================== */
/*                              PROJECT TABLE                                 */
/* ========================================================================== */

interface ProjectsTableProps {
  projects: Project[];
  selectedId: string | null;
  onSelect: (project: Project) => void;

  search: string;
  onSearch: (value: string) => void;

  status: string;
  onStatus: (value: string) => void;

  sort: SortType;
  onSort: (value: SortType) => void;

  page: number;
  onPageChange: (value: number) => void;

  total: number;
  totalPages: number;

  onReset: () => void;
  hasFilters: boolean;

  today: Date;
  locale: string;
  tr: Translate;
}

const ProjectsTable = ({
  projects,
  selectedId,
  onSelect,
  search,
  onSearch,
  status,
  onStatus,
  sort,
  onSort,
  page,
  onPageChange,
  total,
  totalPages,
  onReset,
  hasFilters,
  today,
  locale,
  tr,
}: ProjectsTableProps) => {
  const headers = [
    tr("projects.fields.project", "Project", "المشروع"),
    tr("projects.fields.status", "Status", "الحالة"),
    tr("projects.progress", "Progress", "الإنجاز"),
    tr("projects.fields.deadline", "Deadline", "التسليم"),
    "",
  ];

  return (
    <PortalCard>
      <CardHeader
        icon={<FolderKanban className="h-5 w-5" />}
        title={tr("projects.listTitle", "Project list", "قائمة المشاريع")}
        description={tr(
          "projects.listDescription",
          "Select a project to view its details.",
          "اختر مشروعاً لعرض تفاصيله.",
        )}
        action={
          <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 tabular-nums">
            {total}
          </span>
        }
      />

      {/* Filters */}

      <div className="flex min-w-0 flex-col gap-2.5 border-b border-slate-100 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:px-4">
        <div className="relative min-w-0 flex-1 sm:min-w-[155px]">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

          <input
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder={tr(
              "projects.search",
              "Search projects...",
              "البحث في المشاريع...",
            )}
            aria-label={tr(
              "projects.search",
              "Search projects",
              "البحث في المشاريع",
            )}
            className="h-9 w-full min-w-0 rounded-lg border border-slate-200 bg-white ps-9 pe-3 text-xs text-slate-700 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-50"
          />
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 sm:flex-none">
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-slate-400" />

            <select
              value={status}
              onChange={(event) => onStatus(event.target.value)}
              aria-label={tr("projects.fields.status", "Status", "الحالة")}
              className="h-9 min-w-0 max-w-[150px] flex-1 bg-transparent text-xs font-medium text-slate-600 outline-none"
            >
              <option value="all">
                {tr(
                  "projects.filters.allStatuses",
                  "All Statuses",
                  "جميع الحالات",
                )}
              </option>

              {Object.entries(STATUS_STYLES)
                .filter(([key]) => key !== "unknown")
                .map(([key, item]) => (
                  <option key={key} value={key}>
                    {tr(`projects.status.${key}`, item.label, item.ar)}
                  </option>
                ))}
            </select>
          </div>

          <select
            value={sort}
            onChange={(event) => onSort(event.target.value as SortType)}
            aria-label={tr("projects.sort", "Sort projects", "ترتيب المشاريع")}
            className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 outline-none focus:border-blue-300 sm:flex-none"
          >
            <option value="priority">
              {tr("projects.sort.priority", "Priority", "الأولوية")}
            </option>

            <option value="deadline">
              {tr("projects.sort.deadline", "Deadline", "موعد التسليم")}
            </option>

            <option value="name">
              {tr("projects.sort.name", "Name", "الاسم")}
            </option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={onReset}
              aria-label={tr(
                "common.clearFilters",
                "Clear filters",
                "مسح الفلاتر",
              )}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-500"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {projects.length === 0 ? (
        <EmptyContent
          icon={<Search className="h-5 w-5" />}
          title={tr(
            "projects.noResults",
            "No matching projects",
            "لا توجد مشاريع مطابقة",
          )}
          description={tr(
            "projects.noResultsDescription",
            "Try a different search or change the filters.",
            "جرّب البحث بكلمات أخرى أو تغيير الفلاتر.",
          )}
        />
      ) : (
        <>
          {/* Desktop Table */}

          <div className="projects-wide-table hidden min-w-0">
            <table className="w-full table-fixed border-collapse">
              <colgroup>
                <col className="w-[34%]" />
                <col className="w-[23%]" />
                <col className="w-[17%]" />
                <col className="w-[19%]" />
                <col className="w-[7%]" />
              </colgroup>

              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  {headers.map((header, index) => (
                    <th
                      key={index}
                      scope="col"
                      className={`px-3 py-3 text-[11px] font-medium text-slate-500 ${
                        index === 0 ? "text-start" : "text-center"
                      }`}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {projects.map((project) => {
                  const selected = selectedId === project._id;

                  const client = getClientName(project);

                  const overdue = isOverdue(project, today);

                  return (
                    <tr
                      key={project._id}
                      onClick={() => onSelect(project)}
                      className={`group cursor-pointer border-b border-slate-100 transition-colors last:border-b-0 ${
                        selected ? "bg-blue-50/60" : "hover:bg-slate-50/70"
                      }`}
                    >
                      {/* Project */}

                      <td className="relative px-3 py-3 align-middle">
                        {selected && (
                          <span className="absolute bottom-1 start-0 top-1 w-[3px] rounded-e-full bg-blue-600" />
                        )}

                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={(event) => {
                            event.stopPropagation();
                            onSelect(project);
                          }}
                          className="flex w-full min-w-0 items-center gap-2.5 rounded-md text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
                        >
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                              selected
                                ? "bg-blue-100 text-blue-600"
                                : "bg-slate-100 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600"
                            }`}
                          >
                            <FolderKanban className="h-4 w-4" />
                          </span>

                          <div className="min-w-0 flex-1">
                            <p
                              dir="auto"
                              title={project.title}
                              className={`truncate text-start text-xs font-semibold ${
                                selected ? "text-blue-700" : "text-slate-800"
                              }`}
                            >
                              {project.title || "—"}
                            </p>

                            <p
                              title={[project.number, client]
                                .filter(Boolean)
                                .join(" · ")}
                              className="mt-1 truncate text-[10px] text-slate-500"
                            >
                              {[project.number, client]
                                .filter(Boolean)
                                .join(" · ") || "—"}
                            </p>
                          </div>
                        </button>
                      </td>

                      {/* Status */}

                      <td className="px-2 py-3 text-center align-middle">
                        <StatusBadge status={project.status} tr={tr} />
                      </td>

                      {/* Progress */}

                      <td className="px-3 py-3 align-middle">
                        <ProgressBar project={project} />
                      </td>

                      {/* Deadline */}

                      <td className="px-2 py-3 text-center align-middle">
                        <p
                          className={`text-xs font-medium ${
                            overdue ? "text-rose-600" : "text-slate-700"
                          }`}
                        >
                          {formatDate(getEndDate(project), locale)}
                        </p>

                        <div className="mt-1">
                          <DeadlineBadge
                            project={project}
                            today={today}
                            tr={tr}
                          />
                        </div>
                      </td>

                      {/* Action */}

                      <td className="py-3 pe-2 text-center align-middle">
                        <Link
                          to={`/projects/${project._id}`}
                          onClick={(event) => event.stopPropagation()}
                          title={tr(
                            "projects.openProject",
                            "Open project",
                            "فتح المشروع",
                          )}
                          aria-label={`${tr(
                            "projects.openProject",
                            "Open project",
                            "فتح المشروع",
                          )}: ${project.title || ""}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-100 hover:text-blue-600"
                        >
                          <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile List */}

          <div className="projects-compact-list space-y-2 p-3">
            {projects.map((project) => {
              const selected = selectedId === project._id;

              return (
                <button
                  key={project._id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(project)}
                  className={`w-full min-w-0 rounded-xl border p-3 text-start transition-colors ${
                    selected
                      ? "border-blue-300 bg-blue-50/40"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <FolderKanban className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        dir="auto"
                        className="break-words text-start text-sm font-semibold text-slate-900"
                      >
                        {project.title || "—"}
                      </p>

                      <p className="mt-1 break-words text-[11px] text-slate-500">
                        {[project.number, getClientName(project)]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </p>
                    </div>

                    {selected ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-600" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 rtl:rotate-180" />
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge status={project.status} tr={tr} />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-slate-500">
                        {formatDate(getEndDate(project), locale)}
                      </span>
                      <DeadlineBadge project={project} today={today} tr={tr} />
                    </div>
                  </div>

                  <div className="mt-3 border-t border-slate-100 pt-3">
                    <ProgressBar project={project} />
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Pagination */}

      {total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
          <p className="text-[11px] text-slate-500">
            {tr("projects.pagination.showing", "Showing", "عرض")}{" "}
            <span className="font-medium tabular-nums text-slate-700">
              {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)}
            </span>{" "}
            {tr("projects.pagination.of", "of", "من")} {total}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => onPageChange(page - 1)}
              aria-label={tr("common.previous", "Previous", "السابق")}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
            </button>

            <span className="text-xs font-medium text-slate-600 tabular-nums">
              {page + 1} / {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages - 1}
              onClick={() => onPageChange(page + 1)}
              aria-label={tr("common.next", "Next", "التالي")}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </div>
        </div>
      )}
    </PortalCard>
  );
};

/* ========================================================================== */
/*                           PROJECT LIFECYCLE                                */
/* ========================================================================== */

/* ========================================================================== */
/*                           PROJECT INFORMATION                              */
/* ========================================================================== */

/* ========================================================================== */
/*                          PROJECT INFORMATION ROW                           */
/* ========================================================================== */

const InformationItem = ({
  icon,
  label,
  value,
  color = "text-slate-800",
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  color?: string;
}) => (
  <div className="grid min-w-0 grid-cols-[minmax(0,44%)_minmax(0,1fr)] items-start gap-3 border-b border-slate-100 px-2 py-2.5 last:border-b-0">
    <dt className="flex min-w-0 items-start gap-2 text-xs leading-5 text-slate-500">
      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center text-slate-400">
        {icon}
      </span>
      <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
    </dt>
    <dd
      className={`min-w-0 text-start text-xs font-medium leading-5 [overflow-wrap:anywhere] ${color}`}
    >
      {value ?? "—"}
    </dd>
  </div>
);

/* ========================================================================== */
/*                              PROJECT SUMMARY                               */
/* ========================================================================== */

const ProjectSummary = ({
  project,
  today,
  locale,
  tr,
  onShowCalendar,
  onBackToList,
}: {
  project: Project;
  today: Date;
  locale: string;
  tr: Translate;
  onShowCalendar: (project: Project) => void;
  onBackToList: () => void;
}) => {
  const progress = getProgress(project);
  const manager = getManagerName(project);
  const client = getClientName(project);
  const stages = projectStages(project);
  const overdue = isOverdue(project, today);

  const hasCalendarDate = Boolean(
    parseDate(getEndDate(project)) || parseDate(project.startDate),
  );

  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const longDescription = Boolean(
    project.description &&
    (project.description.length > 180 ||
      project.description.split("\n").length > 3),
  );

  const progressStroke = isCancelled(project)
    ? "#94a3b8"
    : isCompleted(project)
      ? "#10b981"
      : "#2563eb";

  const activeStages =
    stages?.filter((stage) => stage.status === "in_progress") || [];

  return (
    <PortalCard>
      {/* Compact summary toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
          <span className="text-xs font-medium text-slate-600">
            {tr(
              "projects.selectedProject",
              "Selected Project",
              "المشروع المحدد",
            )}
          </span>
        </div>
        <button
          type="button"
          onClick={onBackToList}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-blue-700 focus-visible:ring-2 focus-visible:ring-blue-300"
        >
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
          {tr("projects.backToList", "Project list", "قائمة المشاريع")}
        </button>
      </div>

      <div className="min-w-0 space-y-4 p-4 sm:p-5">
        {/* Project identity */}
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-[1_1_240px] items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-600">
              <FolderKanban className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span
                  dir="ltr"
                  className="text-[11px] font-medium text-slate-500 [overflow-wrap:anywhere]"
                >
                  {project.number || "—"}
                </span>
                <StatusBadge status={project.status} tr={tr} />
              </div>
              <h2
                dir="auto"
                className="text-start text-base font-semibold leading-6 text-slate-900 [overflow-wrap:anywhere] sm:text-lg"
              >
                {project.title || "—"}
              </h2>
            </div>
          </div>
          <Link
            to={`/projects/${project._id}`}
            className="inline-flex min-h-9 max-w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2"
          >
            {tr("projects.openProject", "Open Project", "فتح المشروع")}
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" />
          </Link>
        </div>

        {/* Reported progress and active execution */}
        <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3">
          <div
            role={progress === null ? undefined : "progressbar"}
            aria-label={tr(
              "projects.overallProgress",
              "Overall Progress",
              "التقدم الإجمالي",
            )}
            aria-valuemin={progress === null ? undefined : 0}
            aria-valuemax={progress === null ? undefined : 100}
            aria-valuenow={progress ?? undefined}
            className="relative flex h-16 w-16 shrink-0 items-center justify-center"
          >
            <svg
              viewBox="0 0 100 100"
              className="h-full w-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="50"
                cy="50"
                r="41"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="8"
              />
              {progress !== null && progress > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r="41"
                  fill="none"
                  stroke={progressStroke}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 41}
                  strokeDashoffset={2 * Math.PI * 41 * (1 - progress / 100)}
                  className="transition-all duration-300 motion-reduce:transition-none"
                />
              )}
            </svg>
            <span
              dir="ltr"
              className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-slate-900"
            >
              {progress === null ? "—" : `${progress}%`}
            </span>
          </div>
          <div className="min-w-0 flex-[1_1_160px] space-y-1">
            <h3 className="text-sm font-semibold text-slate-800">
              {tr(
                "projects.overallProgress",
                "Overall Progress",
                "التقدم الإجمالي",
              )}
            </h3>
            <p className="text-[11px] leading-5 text-slate-500">
              {tr(
                "projects.progressDescription",
                "Current reported project completion.",
                "نسبة الإنجاز الحالية المسجلة للمشروع.",
              )}
            </p>
            {activeStages.length > 0 && isActive(project) && (
              <div className="flex min-w-0 items-start gap-1.5 text-xs leading-5">
                <Activity className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                <div className="min-w-0">
                  <span className="text-slate-500">
                    {tr(
                      "projects.currentStage",
                      "Current stage",
                      "المرحلة الحالية",
                    )}
                    {": "}
                  </span>
                  <span
                    dir="auto"
                    className="font-medium text-blue-700 [overflow-wrap:anywhere]"
                  >
                    {activeStages[0].name}
                  </span>
                  {activeStages.length > 1 && (
                    <span
                      title={activeStages
                        .slice(1)
                        .map((stage) => stage.name)
                        .join(", ")}
                      className="ms-1 inline-block rounded bg-blue-100 px-1.5 text-[10px] font-medium text-blue-700"
                    >
                      +{activeStages.length - 1}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* One compact overdue message */}
        {overdue && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-rose-100 bg-rose-50/60 px-3 py-2 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <p className="min-w-0 flex-1 font-medium leading-5">
              {tr(
                "projects.overdueAlert",
                "Project deadline has passed",
                "تم تجاوز موعد تسليم المشروع",
              )}
            </p>
            <Link
              to={`/projects/${project._id}`}
              className="shrink-0 font-semibold hover:underline focus-visible:ring-2 focus-visible:ring-rose-300"
            >
              {tr("projects.review", "Review", "مراجعة")}
            </Link>
          </div>
        )}

        {/* Actual execution stages — existing chevron design */}
        <section className="min-w-0 border-b border-slate-100 pb-4">
          <ProjectStageFlow project={project} tr={tr} locale={locale} compact />
        </section>

        {/* Key-value rows: columns depend on available container space */}
        <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] items-start gap-x-6 gap-y-4">
          {/* Project information */}
          <section className="min-w-0">
            <div className="flex min-h-9 items-center gap-2 border-b border-slate-200 pb-2">
              <Info className="h-4 w-4 shrink-0 text-blue-600" />
              <h3 className="text-sm font-semibold text-slate-800">
                {tr(
                  "projects.information",
                  "Project Information",
                  "معلومات المشروع",
                )}
              </h3>
            </div>
            <dl className="min-w-0">
              <InformationItem
                icon={<User className="h-3.5 w-3.5" />}
                label={tr(
                  "projects.manager",
                  "Project Manager",
                  "مدير المشروع",
                )}
                value={manager || "—"}
              />
              <InformationItem
                icon={<Building2 className="h-3.5 w-3.5" />}
                label={tr("projects.client", "Client", "العميل")}
                value={client || "—"}
              />
              <InformationItem
                icon={<User className="h-3.5 w-3.5" />}
                label={tr("projects.owner", "Project owner", "مالك المشروع")}
                value={relationName(project.ownerId) || "—"}
              />
              <InformationItem
                icon={<Layers3 className="h-3.5 w-3.5" />}
                label={tr("projects.pipeline", "Pipeline", "مسار التنفيذ")}
                value={relationName(project.pipelineId) || "—"}
              />
              <InformationItem
                icon={<Layers3 className="h-3.5 w-3.5" />}
                label={tr(
                  "projects.executionStages",
                  "Execution stages",
                  "مراحل التنفيذ",
                )}
                value={stages === null ? "—" : stages.length}
              />
            </dl>
          </section>

          {/* Key dates */}
          <section className="min-w-0">
            <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <div className="flex min-w-0 items-center gap-2">
                <CalendarDays className="h-4 w-4 shrink-0 text-blue-600" />
                <h3 className="text-sm font-semibold text-slate-800">
                  {tr("projects.keyDates", "Key Dates", "المواعيد الرئيسية")}
                </h3>
              </div>
              {hasCalendarDate && (
                <button
                  type="button"
                  onClick={() => onShowCalendar(project)}
                  className="inline-flex min-h-7 items-center gap-1.5 rounded-md px-1.5 text-[11px] font-medium text-blue-600 hover:bg-blue-50 hover:text-blue-700 focus-visible:ring-2 focus-visible:ring-blue-300"
                >
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  {tr(
                    "projects.calendar.showProject",
                    "View in calendar",
                    "عرض في التقويم",
                  )}
                </button>
              )}
            </div>
            <dl className="min-w-0">
              <InformationItem
                icon={<Calendar className="h-3.5 w-3.5" />}
                label={tr(
                  "projects.fields.startDate",
                  "Start Date",
                  "تاريخ البدء",
                )}
                value={formatDate(project.startDate, locale)}
              />
              <InformationItem
                icon={<Flag className="h-3.5 w-3.5" />}
                label={tr(
                  "projects.fields.deadline",
                  "Deadline",
                  "موعد التسليم",
                )}
                value={formatDate(getEndDate(project), locale)}
                color={overdue ? "text-rose-600" : "text-slate-800"}
              />
              <InformationItem
                icon={<Clock className="h-3.5 w-3.5" />}
                label={tr(
                  "projects.scheduleStatus",
                  "Schedule Status",
                  "حالة الموعد",
                )}
                value={
                  <DeadlineBadge project={project} today={today} tr={tr} />
                }
              />
              {project.actualDeliveryDate && (
                <InformationItem
                  icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  label={tr(
                    "projects.actualDeliveryDate",
                    "Actual delivery",
                    "التسليم الفعلي",
                  )}
                  value={formatDate(project.actualDeliveryDate, locale)}
                />
              )}
              {project.closedAt && (
                <InformationItem
                  icon={<Calendar className="h-3.5 w-3.5" />}
                  label={tr("projects.closedAt", "Closed at", "تاريخ الإغلاق")}
                  value={formatDate(project.closedAt, locale)}
                />
              )}
            </dl>
          </section>
        </div>

        {/* Description */}
        {project.description && (
          <section className="min-w-0 border-t border-slate-100 pt-3">
            <h3 className="mb-1.5 text-xs font-semibold text-slate-800">
              {tr("projects.description", "Project Description", "وصف المشروع")}
            </h3>
            <p
              dir="auto"
              className={`whitespace-pre-wrap text-start text-xs leading-6 text-slate-600 [overflow-wrap:anywhere] ${longDescription && !descriptionExpanded ? "line-clamp-3" : ""}`}
            >
              {project.description}
            </p>
            {longDescription && (
              <button
                type="button"
                aria-expanded={descriptionExpanded}
                onClick={() => setDescriptionExpanded((value) => !value)}
                className="mt-1 rounded text-xs font-semibold text-blue-700 hover:underline focus-visible:ring-2 focus-visible:ring-blue-300"
              >
                {descriptionExpanded
                  ? tr("common.showLess", "Show less", "عرض أقل")
                  : tr("common.showMore", "Show more", "عرض المزيد")}
              </button>
            )}
          </section>
        )}
      </div>
    </PortalCard>
  );
};

/* ========================================================================== */
/*                             CALENDAR EVENT                                 */
/* ========================================================================== */

const CalendarEventRow = ({
  event,
  today,
  locale,
  tr,
  onSelect,
}: {
  event: CalendarEvent;
  today: Date;
  locale: string;
  tr: Translate;
  onSelect: (project: Project) => void;
}) => {
  const isStart = event.type === "start";

  const overdue = !isStart && isOverdue(event.project, today);

  const completed = isCompleted(event.project);

  const cancelled = isCancelled(event.project);

  const dueSoon = !isStart && isDueSoon(event.project, today);

  const color = cancelled
    ? "bg-slate-300"
    : overdue
      ? "bg-rose-500"
      : completed
        ? "bg-emerald-500"
        : dueSoon
          ? "bg-amber-500"
          : "bg-blue-500";

  const iconStyle = cancelled
    ? "bg-slate-100 text-slate-500"
    : overdue
      ? "bg-rose-50 text-rose-600"
      : completed
        ? "bg-emerald-50 text-emerald-600"
        : dueSoon
          ? "bg-amber-50 text-amber-600"
          : "bg-blue-50 text-blue-600";

  return (
    <button
      type="button"
      onClick={() => onSelect(event.project)}
      className="group relative flex w-full min-w-0 items-start gap-2.5 overflow-hidden rounded-lg border border-slate-100 bg-white p-2.5 text-start transition-colors hover:border-blue-200 hover:bg-blue-50/30"
    >
      <span
        className={`absolute bottom-2 start-0 top-2 w-[3px] rounded-e-full ${color}`}
      />

      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconStyle}`}
      >
        {isStart ? (
          <Calendar className="h-4 w-4" />
        ) : (
          <Flag className="h-4 w-4" />
        )}
      </span>

      <div className="min-w-0 flex-1">
        <p
          dir="auto"
          className="break-words text-start text-xs font-semibold leading-5 text-slate-800 group-hover:text-blue-700"
        >
          {event.project.title || "—"}
        </p>

        <p className="mt-0.5 text-[10px] leading-4 text-slate-500">
          {isStart
            ? tr(
                "projects.calendar.projectStart",
                "Project start",
                "بدء المشروع",
              )
            : tr(
                "projects.calendar.projectDeadline",
                "Project deadline",
                "موعد التسليم",
              )}

          {" · "}

          {formatDate(event.date, locale)}
        </p>

        {!isStart && (
          <div className="mt-1.5">
            <DeadlineBadge project={event.project} today={today} tr={tr} />
          </div>
        )}
      </div>

      <ChevronRight className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400 transition-colors group-hover:text-blue-600 rtl:rotate-180" />
    </button>
  );
};

/* ========================================================================== */
/*                             PROJECT CALENDAR                               */
/* ========================================================================== */

const ProjectCalendar = ({
  projects,
  selectedProject,
  today,
  locale,
  tr,
  onSelect,
  focusRequest,
}: {
  projects: Project[];
  selectedProject: Project | null;
  today: Date;
  locale: string;
  tr: Translate;
  onSelect: (project: Project) => void;
  focusRequest: CalendarFocus | null;
}) => {
  const [month, setMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );

  const [selectedDate, setSelectedDate] = useState<Date>(() => today);

  const [scope, setScope] = useState<CalendarScope>("all");

  const effectiveScope = selectedProject ? scope : "all";
  const selectedProjectId = selectedProject?._id;
  const selectedDateKey = selectedProject
    ? dateKey(
        parseDate(getEndDate(selectedProject)) ||
          parseDate(selectedProject.startDate) ||
          today,
      )
    : null;

  // Follow the selected project only in project-specific mode.
  useEffect(() => {
    if (scope !== "selected" || !selectedProjectId || !selectedDateKey) return;
    const date = parseDate(selectedDateKey);
    if (!date) return;
    setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    setSelectedDate(date);
  }, [scope, selectedProjectId, selectedDateKey]);

  useEffect(() => {
    if (!focusRequest || focusRequest.projectId !== selectedProjectId) return;
    const date = focusRequest.date;
    setScope("selected");
    setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    setSelectedDate(date);
  }, [focusRequest, selectedProjectId]);

  const visibleProjects =
    effectiveScope === "selected"
      ? selectedProject
        ? [selectedProject]
        : []
      : projects;

  const events = getCalendarEvents(visibleProjects);

  const eventsByDate = new Map<string, CalendarEvent[]>();

  events.forEach((event) => {
    const key = dateKey(event.date);

    const list = eventsByDate.get(key) || [];

    list.push(event);

    eventsByDate.set(key, list);
  });

  const selectedEvents = eventsByDate.get(dateKey(selectedDate)) || [];
  const nextEvent = events.find(
    (event) => calendarDay(event.date) > calendarDay(selectedDate),
  );

  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  // Monday-first calendar.
  const firstDay = new Date(year, monthIndex, 1);

  const firstDayOffset = (firstDay.getDay() + 6) % 7;

  const totalCells = 42;

  const calendarDays = Array.from(
    { length: totalCells },
    (_, index) => new Date(year, monthIndex, index - firstDayOffset + 1),
  );

  const weekdays = Array.from({ length: 7 }, (_, index) =>
    new Date(2024, 0, index + 1).toLocaleDateString(locale, {
      weekday: "short",
    }),
  );

  const changeMonth = (amount: number) => {
    const next = new Date(year, monthIndex + amount, 1);

    setMonth(next);
    setSelectedDate(next);
  };

  const selectDay = (date: Date) => {
    if (date.getMonth() !== monthIndex || date.getFullYear() !== year) {
      setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    }

    setSelectedDate(date);
  };

  const goToToday = () => {
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));

    setSelectedDate(today);
  };

  return (
    <PortalCard>
      <CardHeader
        icon={<CalendarDays className="h-5 w-5" />}
        title={tr(
          "projects.calendar.title",
          "Project Calendar",
          "تقويم المشاريع",
        )}
        description={tr(
          "projects.calendar.subtitle",
          "Track important project dates.",
          "تابع مواعيد المشاريع المهمة.",
        )}
      />

      <div className="space-y-4 p-4">
        {/* Calendar Scope */}

        <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200/70 bg-slate-50 p-1">
          <button
            type="button"
            aria-pressed={effectiveScope === "all"}
            onClick={() => setScope("all")}
            className={`rounded-md px-2 py-2 text-[11px] font-medium transition-colors ${
              effectiveScope === "all"
                ? "bg-white text-blue-600 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {tr(
              "projects.calendar.allProjects",
              "All Projects",
              "جميع المشاريع",
            )}
          </button>

          <button
            type="button"
            disabled={!selectedProject}
            aria-pressed={effectiveScope === "selected"}
            onClick={() => {
              setScope("selected");

              // The effect above navigates to the selected project's date.
            }}
            className={`rounded-md px-2 py-2 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              effectiveScope === "selected"
                ? "bg-white text-blue-600 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {tr(
              "projects.calendar.selectedProject",
              "Selected Project",
              "المشروع المحدد",
            )}
          </button>
        </div>

        {effectiveScope === "selected" && selectedProject && (
          <div className="flex min-w-0 items-center gap-2 rounded-lg bg-blue-50/60 px-3 py-2 text-xs font-medium text-blue-700">
            <FolderKanban className="h-3.5 w-3.5 shrink-0" />
            <span
              dir="auto"
              className="min-w-0 truncate"
              title={selectedProject.title}
            >
              {selectedProject.title || "—"}
            </span>
          </div>
        )}

        {/* Calendar Navigation */}

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            aria-label={tr(
              "projects.calendar.previousMonth",
              "Previous month",
              "الشهر السابق",
            )}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
          >
            <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
          </button>

          <div className="min-w-0 text-center">
            <p className="text-sm font-semibold text-slate-800">
              {month.toLocaleDateString(locale, {
                month: "long",
                year: "numeric",
              })}
            </p>

            <button
              type="button"
              onClick={goToToday}
              className="mt-0.5 text-[10px] font-medium text-blue-600 hover:underline"
            >
              {tr("projects.calendar.today", "Back to today", "العودة لليوم")}
            </button>
          </div>

          <button
            type="button"
            onClick={() => changeMonth(1)}
            aria-label={tr(
              "projects.calendar.nextMonth",
              "Next month",
              "الشهر التالي",
            )}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
          >
            <ChevronRight className="h-4 w-4 rtl:rotate-180" />
          </button>
        </div>

        {/* Calendar Grid */}

        <div className="rounded-xl border border-slate-200/70 bg-slate-50/40 p-2">
          <div className="mb-2 grid grid-cols-7 gap-1">
            {weekdays.map((day, index) => (
              <div
                key={index}
                className="py-1 text-center text-[10px] font-medium text-slate-400"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((date) => {
              const key = dateKey(date);

              const dayEvents = eventsByDate.get(key) || [];

              const outside = date.getMonth() !== monthIndex;

              const selected = key === dateKey(selectedDate);

              const isToday = key === dateKey(today);

              const hasStart = dayEvents.some(
                (event) => event.type === "start",
              );

              const hasDeadline = dayEvents.some(
                (event) => event.type === "deadline",
              );

              const hasOverdue = dayEvents.some(
                (event) =>
                  event.type === "deadline" && isOverdue(event.project, today),
              );

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => selectDay(date)}
                  aria-pressed={selected}
                  aria-current={isToday ? "date" : undefined}
                  aria-label={`${formatDate(
                    date,
                    locale,
                  )} · ${dayEvents.length} ${tr("projects.calendar.events", "events", "مواعيد")}`}
                  title={`${formatDate(date, locale)} · ${dayEvents.length} ${tr("projects.calendar.events", "events", "مواعيد")}`}
                  className={`relative flex min-h-[39px] min-w-0 flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium transition-colors sm:min-h-[42px] ${
                    selected
                      ? "bg-blue-600 text-white shadow-sm"
                      : isToday
                        ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
                        : outside
                          ? "text-slate-400 hover:bg-slate-100"
                          : "text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                  }`}
                >
                  <span className="tabular-nums">{date.getDate()}</span>
                  {dayEvents.length > 1 && (
                    <span
                      className={`absolute end-0.5 top-0.5 rounded px-0.5 text-[9px] leading-3 tabular-nums ${selected ? "text-white" : "text-slate-600"}`}
                    >
                      {dayEvents.length > 9 ? "9+" : dayEvents.length}
                    </span>
                  )}

                  <div className="flex h-1.5 items-center justify-center gap-1">
                    {hasStart && (
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          selected ? "bg-blue-200" : "bg-blue-500"
                        }`}
                      />
                    )}

                    {hasDeadline && (
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          selected
                            ? hasOverdue
                              ? "bg-rose-300"
                              : "bg-amber-200"
                            : hasOverdue
                              ? "bg-rose-500"
                              : "bg-amber-500"
                        }`}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Calendar Legend */}

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
          <span className="flex items-center gap-1.5 text-[10px] text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />

            {tr("projects.calendar.start", "Start", "بدء")}
          </span>

          <span className="flex items-center gap-1.5 text-[10px] text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />

            {tr("projects.calendar.deadline", "Deadline", "تسليم")}
          </span>

          <span className="flex items-center gap-1.5 text-[10px] text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />

            {tr("projects.calendar.overdue", "Overdue", "متأخر")}
          </span>
        </div>

        {/* Selected Day Events */}

        <div className="border-t border-slate-100 pt-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-semibold text-slate-800">
                {tr(
                  "projects.calendar.selectedDay",
                  "Selected Day",
                  "اليوم المحدد",
                )}
              </h4>

              <p className="mt-1 text-[11px] text-slate-500">
                {selectedDate.toLocaleDateString(locale, {
                  weekday: "long",
                  month: "short",
                  day: "numeric",
                })}
              </p>
            </div>

            <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
              {selectedEvents.length}{" "}
              {tr("projects.calendar.events", "events", "مواعيد")}
            </span>
          </div>

          <div aria-live="polite" className="sr-only">
            {selectedEvents.length}{" "}
            {tr("projects.calendar.events", "events", "مواعيد")}
          </div>
          {selectedEvents.length > 0 ? (
            <div className="max-h-[320px] space-y-2 overflow-y-auto pe-0.5">
              {selectedEvents.map((event) => (
                <CalendarEventRow
                  key={event.id}
                  event={event}
                  today={today}
                  locale={locale}
                  tr={tr}
                  onSelect={onSelect}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-3 py-5 text-center">
              <Calendar className="mb-2 h-5 w-5 text-slate-400" />

              <p className="text-[11px] font-medium text-slate-500">
                {tr(
                  "projects.calendar.noEvents",
                  "No project events on this day",
                  "لا توجد مواعيد مشاريع في هذا اليوم",
                )}
              </p>
              {nextEvent && (
                <button
                  type="button"
                  onClick={() => selectDay(nextEvent.date)}
                  className="mt-2 inline-flex min-h-8 items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline focus-visible:ring-2 focus-visible:ring-blue-300"
                >
                  {tr(
                    "projects.calendar.nextEvent",
                    "Next scheduled date",
                    "الموعد التالي",
                  )}
                  : {formatDate(nextEvent.date, locale)}
                  <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </PortalCard>
  );
};

/* ========================================================================== */
/*                            UPCOMING DEADLINES                              */
/* ========================================================================== */

const UpcomingDeadlines = ({
  projects,
  today,
  locale,
  tr,
  onSelect,
}: {
  projects: Project[];
  today: Date;
  locale: string;
  tr: Translate;
  onSelect: (project: Project) => void;
}) => {
  const [showAll, setShowAll] = useState(false);
  const [filter, setFilter] = useState<DeadlineFilter>("all");
  const deadlines = getCalendarEvents(projects.filter(isActive)).filter(
    (event) => event.type === "deadline",
  );
  const daysUntil = (event: CalendarEvent) =>
    calendarDay(event.date) - calendarDay(today);
  const dueToday = deadlines.filter((event) => daysUntil(event) === 0);
  const thisWeek = deadlines.filter(
    (event) => daysUntil(event) > 0 && daysUntil(event) <= 7,
  );
  const overdue = deadlines.filter((event) => daysUntil(event) < 0);
  const items = [
    {
      key: "all" as const,
      label: tr("projects.calendar.allDeadlines", "All", "الكل"),
      events: deadlines,
      color: "text-slate-700",
    },
    {
      key: "today" as const,
      label: tr("projects.dueToday", "Today", "اليوم"),
      events: dueToday,
      color: "text-blue-700",
    },
    {
      key: "week" as const,
      label: tr("projects.next7Days", "Next 7 days", "7 أيام قادمة"),
      events: thisWeek,
      color: "text-amber-700",
    },
    {
      key: "overdue" as const,
      label: tr("projects.overdue", "Overdue", "متأخرة"),
      events: overdue,
      color: "text-rose-700",
    },
  ];
  const filtered =
    items.find((item) => item.key === filter)?.events ?? deadlines;
  const visible = showAll ? filtered : filtered.slice(0, 4);
  return (
    <PortalCard>
      <CardHeader
        icon={<Clock className="h-5 w-5" />}
        title={tr(
          "projects.deadlinesTitle",
          "Project Deadlines",
          "مواعيد التسليم",
        )}
        description={tr(
          "projects.deadlinesSubtitle",
          "Active projects only",
          "المشاريع النشطة فقط",
        )}
        iconClass="bg-amber-50 text-amber-600 ring-amber-100"
      />
      <div className="p-3.5 space-y-3">
        <div
          role="group"
          aria-label={tr(
            "projects.deadlineFilter",
            "Filter deadlines",
            "تصفية المواعيد",
          )}
          className="grid grid-cols-2 gap-1 rounded-lg bg-slate-50 p-1"
        >
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={filter === item.key}
              onClick={() => {
                setFilter(item.key);
                setShowAll(false);
              }}
              className={`flex min-h-10 min-w-0 items-center justify-between gap-1 rounded-md px-2 py-1.5 text-start text-[11px] font-medium focus-visible:ring-2 focus-visible:ring-blue-300 ${filter === item.key ? "bg-white text-blue-700 ring-1 ring-blue-100 shadow-sm" : "text-slate-600 hover:bg-white"}`}
            >
              <span className="min-w-0 break-words">{item.label}</span>
              <span
                className={`shrink-0 rounded-md px-1.5 py-0.5 font-semibold tabular-nums ${filter === item.key ? "bg-blue-50 text-blue-700" : item.color}`}
              >
                {item.events.length}
              </span>
            </button>
          ))}
        </div>
        {visible.length ? (
          <div className="space-y-2">
            {visible.map((event) => (
              <CalendarEventRow
                key={event.id}
                event={event}
                today={today}
                locale={locale}
                tr={tr}
                onSelect={onSelect}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-200 py-5 text-center text-xs text-slate-500">
            <Calendar className="mx-auto mb-2 h-5 w-5 text-slate-400" />
            {tr(
              "projects.noMatchingDeadlines",
              "No deadlines in this view",
              "لا توجد مواعيد ضمن هذا العرض",
            )}
          </div>
        )}
        {filtered.length > 4 && (
          <button
            type="button"
            aria-expanded={showAll}
            onClick={() => setShowAll((previous) => !previous)}
            className="flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-xs font-medium text-blue-700 hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-300"
          >
            {showAll
              ? tr("common.showLess", "Show less", "عرض أقل")
              : `${tr("common.viewAll", "View all", "عرض الكل")} (${filtered.length})`}
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
          </button>
        )}
      </div>
    </PortalCard>
  );
};

/* ========================================================================== */
/*                              ATTENTION CARD                                */
/* ========================================================================== */

const AttentionCard = ({
  projects,
  today,
  tr,
  onSelect,
  onViewAll,
}: {
  projects: Project[];
  today: Date;
  tr: Translate;
  onSelect: (project: Project) => void;
  onViewAll: () => void;
}) => {
  const attention = sortProjects(
    projects.filter(
      (project) => isWaiting(project) || project.status === "final_review",
    ),
    "priority",
    today,
  );

  if (!attention.length) return null;

  return (
    <PortalCard>
      <CardHeader
        icon={<AlertCircle className="h-5 w-5" />}
        title={tr(
          "projects.followUpTitle",
          "Waiting & Review",
          "الانتظار والمراجعة",
        )}
        description={`${attention.length} ${tr(
          "projects.attentionDescription",
          "projects awaiting follow-up or review",
          "مشاريع تنتظر المتابعة أو المراجعة",
        )}`}
        iconClass="bg-rose-50 text-rose-600 ring-rose-100"
      />

      <div className="space-y-2 p-4">
        {attention.slice(0, 3).map((project) => {
          const overdue = isOverdue(project, today);

          const urgent = isDueSoon(project, today);

          return (
            <button
              key={project._id}
              type="button"
              onClick={() => onSelect(project)}
              className={`group flex w-full min-w-0 items-start gap-2.5 rounded-lg border p-3 text-start transition-colors ${
                overdue
                  ? "border-rose-100 bg-rose-50/40 hover:bg-rose-50"
                  : "border-amber-100 bg-amber-50/30 hover:bg-amber-50"
              }`}
            >
              <AlertCircle
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  overdue ? "text-rose-500" : "text-amber-500"
                }`}
              />

              <div className="min-w-0 flex-1">
                <p
                  dir="auto"
                  className="break-words text-start text-xs font-semibold leading-5 text-slate-800"
                >
                  {project.title || "—"}
                </p>

                <div className="mt-1.5">
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge status={project.status} tr={tr} />
                    {(overdue || urgent) && (
                      <DeadlineBadge project={project} today={today} tr={tr} />
                    )}
                  </div>
                </div>
              </div>

              <ChevronRight className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400 rtl:rotate-180" />
            </button>
          );
        })}

        {attention.length > 0 && (
          <button
            type="button"
            onClick={onViewAll}
            className="flex w-full items-center justify-center gap-2 pt-2 text-xs font-medium text-blue-600 hover:underline"
          >
            {tr(
              "projects.viewAllAttention",
              "View all attention projects",
              "عرض جميع المشاريع التي تحتاج متابعة",
            )}
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
          </button>
        )}
      </div>
    </PortalCard>
  );
};

/* ========================================================================== */
/*                              LOADING STATE                                 */
/* ========================================================================== */

const ProjectsSkeleton = () => (
  <div role="status" aria-label="Loading projects" className="space-y-4">
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {Array.from({ length: 5 }, (_, index) => (
        <div
          key={index}
          className="flex animate-pulse items-center gap-3 rounded-xl border border-slate-200 bg-white p-4"
        >
          <div className="h-10 w-10 rounded-xl bg-slate-100" />

          <div className="flex-1 space-y-2">
            <div className="h-5 w-10 rounded bg-slate-200" />

            <div className="h-3 w-20 max-w-full rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>

    <div className="projects-workspace grid min-w-0 grid-cols-1 gap-4">
      <div className="space-y-4">
        <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-5 h-5 w-36 rounded bg-slate-200" />

          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="flex items-center gap-3 border-b border-slate-100 py-4 last:border-b-0"
            >
              <div className="h-9 w-9 rounded-lg bg-slate-100" />

              <div className="h-3 flex-1 rounded bg-slate-100" />

              <div className="h-3 w-16 rounded bg-slate-100" />

              <div className="h-3 w-12 rounded bg-slate-100" />
            </div>
          ))}
        </div>

        <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>

      <div className="space-y-4">
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />

        <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    </div>
  </div>
);

/* ========================================================================== */
/*                                 MAIN PAGE                                  */
/* ========================================================================== */

const Projects = () => {
  const { t, i18n } = useTranslation();

  const { projects, loading, error, refetch } = useProjects();

  const locale = i18n.resolvedLanguage || i18n.language || "en";

  const rtl = i18n.dir(locale) === "rtl";

  const isArabic = /^ar(?:-|$)/i.test(locale);

  const tr: Translate = (key, en, ar) =>
    t(key, {
      defaultValue: isArabic ? ar : en,
    });

  const today = new Date();

  const allProjects: Project[] = Array.isArray(projects)
    ? (projects as Project[])
    : [];

  const detailsRef = useRef<HTMLDivElement | null>(null);

  const tableRef = useRef<HTMLDivElement | null>(null);
  const calendarRef = useRef<HTMLDivElement | null>(null);
  const [calendarFocus, setCalendarFocus] = useState<CalendarFocus | null>(
    null,
  );

  /* ------------------------------------------------------------------------ */
  /*                                  STATE                                   */
  /* ------------------------------------------------------------------------ */

  const [filter, setFilter] = useState<FilterType>("all");

  const [search, setSearch] = useState("");

  const [status, setStatus] = useState("all");

  const [sort, setSort] = useState<SortType>("priority");

  const [page, setPage] = useState(0);

  const [selectedId, setSelectedId] = useState<string | null>(null);

  /* ------------------------------------------------------------------------ */
  /*                             FILTERED PROJECTS                            */
  /* ------------------------------------------------------------------------ */

  const keyword = search.trim().toLowerCase();

  const filteredProjects = sortProjects(
    allProjects.filter((project) => {
      const matchesSearch =
        !keyword ||
        [
          project.title,
          project.number,
          project.description,
          getManagerName(project),
          getClientName(project),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(keyword);

      const matchesStatus = status === "all" || project.status === status;

      return (
        matchesSearch && matchesStatus && matchesFilter(project, filter, today)
      );
    }),
    sort,
    today,
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProjects.length / PAGE_SIZE),
  );

  const selectedIndex = filteredProjects.findIndex(
    (project) => project._id === selectedId,
  );
  const currentPage =
    selectedIndex >= 0
      ? Math.floor(selectedIndex / PAGE_SIZE)
      : Math.min(page, totalPages - 1);

  const paginatedProjects = filteredProjects.slice(
    currentPage * PAGE_SIZE,
    (currentPage + 1) * PAGE_SIZE,
  );

  const selectedProject =
    paginatedProjects.find((project) => project._id === selectedId) ||
    paginatedProjects[0] ||
    null;

  /* ------------------------------------------------------------------------ */
  /*                                 HANDLERS                                 */
  /* ------------------------------------------------------------------------ */

  const handleFilter = (value: FilterType) => {
    setCalendarFocus(null);
    setFilter(value);
    setStatus("all");
    setPage(0);
    setSelectedId(null);
  };

  const handleSearch = (value: string) => {
    setCalendarFocus(null);
    setSearch(value);
    setPage(0);
  };

  const handleStatus = (value: string) => {
    setCalendarFocus(null);
    setStatus(value);
    setFilter("all");
    setPage(0);
    setSelectedId(null);
  };

  const handleSort = (value: SortType) => {
    setSort(value);
    setPage(0);
  };

  const handleReset = () => {
    setCalendarFocus(null);
    setSearch("");
    setStatus("all");
    setFilter("all");
    setSort("priority");
    setPage(0);
    setSelectedId(null);
  };

  const handlePageChange = (nextPage: number) => {
    setCalendarFocus(null);
    if (nextPage < 0 || nextPage >= totalPages) {
      return;
    }

    setPage(nextPage);

    setSelectedId(filteredProjects[nextPage * PAGE_SIZE]?._id || null);
  };

  const scrollToSection = (element: HTMLDivElement | null) => {
    window.requestAnimationFrame(() => {
      element?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "start",
      });
    });
  };
  const scrollToDetails = () => scrollToSection(detailsRef.current);
  const handleShowCalendar = (project: Project) => {
    const date = parseDate(getEndDate(project)) || parseDate(project.startDate);
    if (!date) return;
    setCalendarFocus({ date, projectId: project._id });
    scrollToSection(calendarRef.current);
  };

  const handleSelectProject = (project: Project) => {
    setCalendarFocus(null);
    setSelectedId(project._id);

    if ((tableRef.current?.clientWidth ?? 0) < 600) {
      scrollToDetails();
    }
  };

  const handleCalendarSelect = (project: Project) => {
    setCalendarFocus(null);
    // Restore visibility when an event belongs
    // to a project excluded by current filters.

    const visibleIndex = filteredProjects.findIndex(
      (item) => item._id === project._id,
    );

    if (visibleIndex >= 0) {
      setPage(Math.floor(visibleIndex / PAGE_SIZE));
    } else {
      const sorted = sortProjects(allProjects, sort, today);

      const index = sorted.findIndex((item) => item._id === project._id);

      setFilter("all");
      setStatus("all");
      setSearch("");

      setPage(Math.floor(Math.max(0, index) / PAGE_SIZE));
    }

    setSelectedId(project._id);

    scrollToDetails();
  };

  const handleAttentionViewAll = () => {
    setSearch("");

    handleFilter("attention");

    scrollToSection(tableRef.current);
  };

  /* ------------------------------------------------------------------------ */
  /*                                  RENDER                                  */
  /* ------------------------------------------------------------------------ */

  return (
    <Layout>
      <div className="min-h-screen">
        <main
          dir={rtl ? "rtl" : "ltr"}
          className="mx-auto max-w-7xl px-2 py-3 sm:px-6 sm:py-6 lg:px-8"
          style={{
            containerType: "inline-size",
            containerName: "projects-page",
          }}
        >
          <style>{`
            @container projects-page (min-width: 700px) and (max-width: 959px) {
              .projects-aside { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            }
            @container projects-page (min-width: 960px) {
              .projects-workspace { grid-template-columns: minmax(0, 1fr) minmax(288px, 30%); }
              .projects-aside { grid-template-columns: minmax(0, 1fr); }
            }
            @container (min-width: 600px) {
              .projects-main-column .projects-wide-table { display: block; }
              .projects-main-column .projects-compact-list { display: none; }
            }
            @supports not (container-type: inline-size) {
              @media (min-width: 1280px) {
                .projects-workspace { grid-template-columns: minmax(0, 1fr) 300px; }
              }
            }
          `}</style>
          {/* ================================================================ */}
          {/* PAGE HEADER                                                      */}
          {/* ================================================================ */}

          <header className="mb-4 flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-slate-200 pb-3 sm:mb-5 sm:pb-4">
            {/* Page identity */}
            <div className="flex min-w-0 flex-[1_1_280px] items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                <FolderKanban className="h-5 w-5" strokeWidth={1.8} />
              </span>

              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-semibold leading-7 tracking-tight text-slate-900 [overflow-wrap:anywhere] sm:text-2xl">
                  {tr("projects.title", "My Projects", "مشاريعي")}
                </h1>
                <p className="mt-0.5 text-xs leading-5 text-slate-500 [overflow-wrap:anywhere]">
                  {tr(
                    "projects.workspaceSubtitle",
                    "Track your projects, progress and important deadlines.",
                    "تابع مشاريعك ونسب الإنجاز والمواعيد المهمة.",
                  )}
                </p>
              </div>
            </div>

            {/* Date and page actions */}
            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-3 gap-y-2">
              <div className="flex min-w-0 items-center gap-2 pe-1 sm:pe-3">
                <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium leading-4 text-slate-500">
                    {today.toLocaleDateString(locale, { weekday: "long" })}
                  </p>
                  <time
                    dateTime={dateKey(today)}
                    className="block text-xs font-semibold leading-5 text-slate-700 [overflow-wrap:anywhere]"
                  >
                    {formatDate(today, locale)}
                  </time>
                </div>
              </div>

              {(allProjects.length > 0 || refetch) && (
                <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
                  {allProjects.length > 0 && (
                    <button
                      type="button"
                      onClick={() => scrollToSection(calendarRef.current)}
                      aria-label={tr(
                        "projects.calendar.title",
                        "Project Calendar",
                        "تقويم المشاريع",
                      )}
                      className="inline-flex min-h-9 min-w-0 max-w-full items-center justify-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition-colors hover:border-blue-200 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
                    >
                      <Calendar className="h-4 w-4 shrink-0" />
                      <span className="min-w-0 [overflow-wrap:anywhere]">
                        {tr(
                          "projects.calendar.shortTitle",
                          "Calendar",
                          "التقويم",
                        )}
                      </span>
                    </button>
                  )}

                  {refetch && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void refetch()}
                      aria-label={tr("common.refresh", "Refresh", "تحديث")}
                      className="inline-flex min-h-9 min-w-0 max-w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-blue-200 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4 shrink-0" />
                      )}
                      <span className="min-w-0 [overflow-wrap:anywhere]">
                        {tr("common.refresh", "Refresh", "تحديث")}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </header>

          {/* ================================================================ */}
          {/* LOADING                                                          */}
          {/* ================================================================ */}

          {loading && allProjects.length === 0 ? (
            <ProjectsSkeleton />
          ) : error && allProjects.length === 0 ? (
            /* ============================================================== */
            /* ERROR STATE                                                    */
            /* ============================================================== */

            <PortalCard>
              <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 px-5 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 ring-1 ring-rose-100">
                  <AlertCircle className="h-7 w-7" />
                </div>

                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {tr(
                      "projects.errorTitle",
                      "Failed to load projects",
                      "تعذر تحميل المشاريع",
                    )}
                  </h3>

                  <p className="mt-1.5 text-sm text-slate-500">
                    {typeof error === "string"
                      ? error
                      : tr(
                          "projects.errorDescription",
                          "Please try again.",
                          "يرجى المحاولة مرة أخرى.",
                        )}
                  </p>
                </div>

                {refetch && (
                  <button
                    type="button"
                    onClick={() => void refetch()}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <RefreshCw className="h-4 w-4" />

                    {tr("common.retry", "Retry", "إعادة المحاولة")}
                  </button>
                )}
              </div>
            </PortalCard>
          ) : allProjects.length === 0 ? (
            /* ============================================================== */
            /* EMPTY STATE                                                    */
            /* ============================================================== */

            <PortalCard>
              <div className="flex min-h-[320px] flex-col items-center justify-center px-5">
                <EmptyContent
                  icon={<FolderKanban className="h-6 w-6" />}
                  title={tr(
                    "projects.noProjects",
                    "No projects yet",
                    "لا توجد مشاريع بعد",
                  )}
                  description={tr(
                    "projects.emptyWorkspace",
                    "Your assigned projects will appear here.",
                    "ستظهر هنا المشاريع المسندة إليك.",
                  )}
                />
              </div>
            </PortalCard>
          ) : (
            /* ============================================================== */
            /* PROJECT WORKSPACE                                              */
            /* ============================================================== */

            <div className="min-w-0 space-y-4 sm:space-y-5">
              {/* Refresh Error */}

              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs text-amber-700"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />

                  {tr(
                    "projects.refreshError",
                    "Could not refresh projects. Showing available data.",
                    "تعذر تحديث المشاريع. يتم عرض البيانات المتوفرة.",
                  )}
                </div>
              )}

              {/* Statistics */}

              <ProjectStats
                projects={allProjects}
                filter={filter}
                onChange={handleFilter}
                today={today}
                tr={tr}
              />

              {/* Main Workspace Grid */}

              <div className="projects-workspace grid min-w-0 grid-cols-1 items-start gap-4">
                {/* ========================================================== */}
                {/* MAIN CONTENT                                               */}
                {/* ========================================================== */}

                <div
                  className="projects-main-column min-w-0 space-y-4"
                  style={{ containerType: "inline-size" }}
                >
                  {/* Projects Table */}

                  <div ref={tableRef} className="min-w-0 scroll-mt-24">
                    <ProjectsTable
                      projects={paginatedProjects}
                      selectedId={selectedProject?._id || null}
                      onSelect={handleSelectProject}
                      search={search}
                      onSearch={handleSearch}
                      status={status}
                      onStatus={handleStatus}
                      sort={sort}
                      onSort={handleSort}
                      page={currentPage}
                      onPageChange={handlePageChange}
                      total={filteredProjects.length}
                      totalPages={totalPages}
                      onReset={handleReset}
                      hasFilters={Boolean(
                        search ||
                        status !== "all" ||
                        filter !== "all" ||
                        sort !== "priority",
                      )}
                      today={today}
                      locale={locale}
                      tr={tr}
                    />
                  </div>

                  {/* Selected Project Details */}

                  <div ref={detailsRef} className="min-w-0 scroll-mt-24">
                    {selectedProject ? (
                      <ProjectSummary
                        key={selectedProject._id}
                        project={selectedProject}
                        onShowCalendar={handleShowCalendar}
                        onBackToList={() => scrollToSection(tableRef.current)}
                        today={today}
                        locale={locale}
                        tr={tr}
                      />
                    ) : (
                      <PortalCard>
                        <EmptyContent
                          icon={<FolderKanban className="h-6 w-6" />}
                          title={tr(
                            "projects.noSelection",
                            "No project selected",
                            "لم يتم تحديد مشروع",
                          )}
                          description={tr(
                            "projects.selectDescription",
                            "Select a project to see its progress and details.",
                            "اختر مشروعاً لعرض تفاصيله ونسبة إنجازه.",
                          )}
                        />
                      </PortalCard>
                    )}
                  </div>
                </div>

                {/* ========================================================== */}
                {/* CALENDAR AND PROJECT DEADLINES                             */}
                {/* ========================================================== */}

                <aside className="projects-aside grid min-w-0 grid-cols-1 items-start gap-4">
                  <div ref={calendarRef} className="min-w-0 scroll-mt-24">
                    <ProjectCalendar
                      projects={allProjects}
                      selectedProject={selectedProject}
                      today={today}
                      locale={locale}
                      tr={tr}
                      onSelect={handleCalendarSelect}
                      focusRequest={calendarFocus}
                    />
                  </div>

                  <UpcomingDeadlines
                    projects={allProjects}
                    today={today}
                    locale={locale}
                    tr={tr}
                    onSelect={handleCalendarSelect}
                  />

                  <AttentionCard
                    projects={allProjects}
                    today={today}
                    tr={tr}
                    onSelect={handleCalendarSelect}
                    onViewAll={handleAttentionViewAll}
                  />
                </aside>
              </div>
            </div>
          )}
        </main>
      </div>
    </Layout>
  );
};

export default Projects;
