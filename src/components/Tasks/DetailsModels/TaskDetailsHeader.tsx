// Headers and tabs of the task details window.
import { memo } from "react";
import {
  X,
  ChevronRight,
  ArrowLeft,
  MessageSquare,
  FileText,
  CheckCircle,
  Circle,
  AlertCircle,
  Zap,
  Pause,
  Clock,
  type LucideIcon,
} from "@/components/icons";
import type { TaskEntity, Workspace, List } from "./TaskDetailsModal";

interface StatusConfig {
  bg: string;
  text: string;
  iconColor: string;
  icon: LucideIcon;
  label: string;
  dotColor: string;
  pulse: boolean;
}

interface StatusConfigs {
  [key: string]: StatusConfig;
}

interface Tab {
  id: string;
  icon: LucideIcon;
  label: string;
}

interface MobileHeaderProps {
  entity: TaskEntity | null;
  onClose: () => void;
  statusConfig: StatusConfig;
  listName: List | null;
}

interface DesktopHeaderProps {
  modalTitle: string;
  entity: TaskEntity | null;
  onClose: () => void;
  statusConfig: StatusConfig;
  workspace: Workspace | null;
  folderName: string | null;
  listName: List | null;
}

interface MobileTabsProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  activityCount: number;
}

// ==================== STATUS CONFIG ====================

const STATUS_CONFIGS: StatusConfigs = {
  todo: {
    bg: "bg-slate-100",
    text: "text-slate-700",
    iconColor: "text-slate-500",
    icon: Circle,
    label: "To Do",
    dotColor: "bg-slate-400",
    pulse: false,
  },
  in_progress: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    iconColor: "text-blue-500",
    icon: Zap,
    label: "In Progress",
    dotColor: "bg-blue-500",
    pulse: true,
  },
  review: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    iconColor: "text-amber-500",
    icon: AlertCircle,
    label: "Review",
    dotColor: "bg-amber-500",
    pulse: true,
  },
  done: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    iconColor: "text-emerald-500",
    icon: CheckCircle,
    label: "Done",
    dotColor: "bg-emerald-500",
    pulse: false,
  },
  cancelled: {
    bg: "bg-red-50",
    text: "text-red-700",
    iconColor: "text-red-500",
    icon: X,
    label: "Cancelled",
    dotColor: "bg-red-500",
    pulse: false,
  },
  pending: {
    bg: "bg-yellow-50",
    text: "text-yellow-700",
    iconColor: "text-yellow-500",
    icon: Clock,
    label: "Pending",
    dotColor: "bg-yellow-500",
    pulse: false,
  },
  on_hold: {
    bg: "bg-purple-50",
    text: "text-purple-700",
    iconColor: "text-purple-500",
    icon: Pause,
    label: "On Hold",
    dotColor: "bg-purple-500",
    pulse: false,
  },
};

export const getStatusConfig = (status: string | undefined): StatusConfig => {
  if (!status) return STATUS_CONFIGS.todo;
  return STATUS_CONFIGS[status] || STATUS_CONFIGS.todo;
};

// ==================== MOBILE HEADER ====================

export const MobileHeader = memo(
  ({ entity, onClose, statusConfig, listName }: MobileHeaderProps) => (
    <div className="relative px-4 py-3 bg-white border-b border-slate-200/50 safe-area-top">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 active:bg-slate-200 transition touch-feedback hover:bg-slate-200"
          aria-label="Go back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-800 truncate">
              {entity?.title || "Task"}
            </h3>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span
              className={`
              inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full 
              text-caption font-semibold transition-all duration-200
              ${statusConfig.bg} ${statusConfig.text}
              hover:scale-105 hover:shadow-sm cursor-default
            `}
            >
              <statusConfig.icon
                className={`h-3 w-3 ${statusConfig.iconColor}`}
                strokeWidth={2.5}
              />
              {statusConfig.label}
            </span>
            <span className="text-caption text-slate-300 select-none">•</span>
            <span className="text-caption text-slate-500 truncate max-w-[120px] font-medium hover:text-slate-700 transition-colors duration-200">
              {listName?.name || "No List"}
            </span>
          </div>
        </div>
      </div>
    </div>
  ),
);

MobileHeader.displayName = "MobileHeader";

// ==================== DESKTOP HEADER ====================

export const DesktopHeader = memo(
  ({
    entity,
    onClose,
    statusConfig,
    workspace,
    folderName,
    listName,
    modalTitle,
  }: DesktopHeaderProps) => (
    <div
      className="relative shrink-0 overflow-hidden px-6 py-4 md:px-7 md:py-5"
      style={{
        background:
          "linear-gradient(180deg, rgba(37, 99, 235, 0.12), rgba(244, 247, 251, 0))",
      }}
    >
      <div className="absolute -right-8 -top-10 h-24 w-24 rounded-full bg-blue-200/20 blur-2xl sm:-right-10 sm:-top-12 sm:h-32 sm:w-32" />
      <div className="absolute -left-8 top-6 h-20 w-20 rounded-full bg-indigo-200/20 blur-2xl sm:-left-10 sm:top-8 sm:h-24 sm:w-24" />

      <div className="relative flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/25">
            <span className="text-lg font-bold">
              {entity?.title?.charAt(0)?.toUpperCase() || "T"}
            </span>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium text-blue-600/80">{modalTitle}</p>{" "}
            <h3 className="text-lg font-bold text-blue-900 truncate max-w-[400px]">
              {entity?.title}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/60 text-slate-400 transition hover:bg-white/80 hover:text-slate-600 backdrop-blur-sm hover:shadow-sm"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="relative mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        <span className="font-medium text-slate-700">{workspace?.name}</span>
        <ChevronRight className="h-3 w-3 text-slate-400" />
        <span className="text-slate-600">{folderName || "No Folder"}</span>
        <ChevronRight className="h-3 w-3 text-slate-400" />
        <span className="text-slate-600">{listName?.name}</span>
        <ChevronRight className="h-3 w-3 text-slate-400" />
        <span
          className={`
          inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full 
          text-caption font-medium transition-all duration-200
          ${statusConfig.bg} ${statusConfig.text}
          hover:scale-105 hover:shadow-sm cursor-default
        `}
        >
          <span className="relative flex h-1.5 w-1.5">
            <span
              className={`
              absolute inline-flex h-full w-full rounded-full 
              ${statusConfig.dotColor} 
              ${statusConfig.pulse ? "animate-ping opacity-75" : ""}
            `}
            />
            <span
              className={`
              relative inline-flex h-1.5 w-1.5 rounded-full 
              ${statusConfig.dotColor}
            `}
            />
          </span>
          {statusConfig.label}
        </span>
      </div>
    </div>
  ),
);

DesktopHeader.displayName = "DesktopHeader";

// ==================== MOBILE TABS ====================

export const MobileTabs = memo(
  ({ activeTab, setActiveTab, activityCount }: MobileTabsProps) => {
    const tabs: Tab[] = [
      { id: "details", icon: FileText, label: "Details" },
      {
        id: "activity",
        icon: MessageSquare,
        label: `Activity (${activityCount})`,
      },
    ];

    return (
      <div className="shrink-0 bg-white border-b border-slate-200/50 px-4">
        <div className="flex gap-0.5">
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
              relative flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-medium transition-all
              ${
                activeTab === tab.id
                  ? "text-blue-600"
                  : "text-slate-400 hover:text-slate-600"
              }
            `}
            >
              <tab.icon
                className={`h-4.5 w-4.5 ${activeTab === tab.id ? "text-blue-600" : "text-slate-400"}`}
              />
              <span>{tab.label}</span>
              {activeTab === tab.id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full" />
              )}
            </button>
          ))}
        </div>
      </div>
    );
  },
);

MobileTabs.displayName = "MobileTabs";
