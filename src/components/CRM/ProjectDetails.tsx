import { useCallback, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Link, useParams, useSearchParams } from "react-router-dom";

import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Clock,
  FolderKanban,
  Layers3,
  Loader2,
  RefreshCw,
  User,
  CalendarDays,
  ChevronRight,
  Info,
  LayoutDashboard,
  Lock,
  Flag,
  ArrowRight,
  CheckCircle2,
  PackageCheck,
} from "@/components/icons";

import PortalCard from "@/components/portal/PortalCard";

import { useProjects } from "@/hooks/CRM/useProjects";
import { useGetWorkspaceTreeQuery } from "@/rtk/Tasks/workspaceApi";

import { useToast } from "@/hooks/use-toast";
import { resolveEffectiveListRole } from "@/lib/permissions";

import {
  getId,
  relationName,
  projectClient,
  currentStageName,
  projectStages,
  projectStatusLabel,
  stageDate,
  overdueDate,
  isStageOverdue,
  stageStyles,
  stageLabel,
  StageBadge,
} from "./ProjectExecution";

import type {
  PortalProject,
  ProjectStage,
  Translate,
} from "./ProjectExecution";

import ProjectStageTasks from "./ProjectStageTasks";
import ProjectMonitoring from "./ProjectMonitoring";

import StageTransition, {
  getTransitionPlan,
  getApiErrorMessage,
} from "./StageTransition";

import type { StageContext } from "./ProjectStageTasks";

import { useUpdateMyProjectStatusMutation } from "@/rtk/CRM/projectApi";


// ======================================================
// CONSTANTS
// ======================================================

const outline =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

const operational = [
  "new",
  "planning",
  "in_progress",
  "waiting_client",
  "waiting_external",
  "final_review",
];

// ======================================================
// HELPERS
// ======================================================

const isLocked = (project: PortalProject) =>
  !operational.includes(project.status || "");

const arr = (value: any): any[] => (Array.isArray(value) ? value : []);

const hasCompletedExecution = (stages?: ProjectStage[] | null) => {
  const requiredStages = (stages ?? []).filter(
    (stage) => stage.status !== "skipped",
  );

  return (
    requiredStages.length > 0 &&
    requiredStages.every((stage) => stage.status === "completed")
  );
};

// ======================================================
// GET STAGE CONTEXT
// ======================================================

const getStageContext = (
  tree: any[],
  project: PortalProject,
  stage?: ProjectStage,
): StageContext | null => {
  if (!stage) return null;

  const wsId = getId(project.externalWorkspaceId);
  const folderId = getId(project.externalFolderId);
  const listId = getId(stage.externalListId);

  if (!wsId || !folderId || !listId) {
    return null;
  }

  const workspace = tree.find((workspace) => getId(workspace) === wsId);

  const folder = arr(workspace?.folders).find(
    (folder) =>
      getId(folder) === folderId &&
      (!folder.projectId || getId(folder.projectId) === project._id),
  );

  const list = arr(folder?.lists).find(
    (list) =>
      getId(list) === listId &&
      (!list.stageId || getId(list.stageId) === stage._id),
  );

  return workspace && folder && list
    ? {
        workspace,
        folder,
        list,
      }
    : null;
};

// ======================================================
// DISPLAY FIELD
// ======================================================

function Field({ label, value }: { label: string; value: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,42%)_minmax(0,1fr)] gap-3 border-b border-slate-100 px-1 py-2.5 last:border-b-0">
      <dt className="text-xs leading-5 text-slate-500 [overflow-wrap:anywhere]">
        {label}
      </dt>

      <dd className="min-w-0 text-start text-xs font-medium leading-5 text-slate-800 [overflow-wrap:anywhere]">
        {value ?? "—"}
      </dd>
    </div>
  );
}

// ======================================================
// STATUS EDITOR
// ======================================================

function StatusEditor({
  value,
  options,
  label,
  disabled,
  onSave,
}: {
  value: string;

  options: {
    value: string;
    label: string;
  }[];

  label: string;
  disabled: boolean;

  onSave: (next: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [next, setNext] = useState(value);

  const [saving, setSaving] = useState(false);

  return (
    <div className="flex min-w-0 flex-wrap items-end gap-2">
      <label className="block w-full max-w-[220px] min-w-0 text-xs text-slate-500">
        {label}

        <select
          value={next}
          disabled={disabled || saving}
          onChange={(event) => setNext(event.target.value)}
          className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        className={`${outline} w-auto shrink-0`}
        disabled={disabled || saving || value === next}
        onClick={async () => {
          setSaving(true);

          try {
            await onSave(next);
          } finally {
            setSaving(false);
          }
        }}
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}

        {t("projectDetails.save")}
      </button>
    </div>
  );
}

// ======================================================
// PROJECT SECTIONS
// ======================================================

type Section = "overview" | "execution" | "schedule" | "monitoring";

const sections: Section[] = ["overview", "execution", "schedule", "monitoring"];

// ======================================================
// CLIENT STATUS LABELS
// ======================================================


// ======================================================
// PROJECT STATUS COLORS
// ======================================================

const statusColor = (status?: string) => {
  switch (status) {
    case "in_progress":
      return "bg-blue-50 text-blue-700 ring-blue-100";

    case "delivered":
      return "bg-emerald-50 text-emerald-700 ring-emerald-100";

    case "waiting_client":
    case "waiting_external":
      return "bg-amber-50 text-amber-700 ring-amber-100";

    case "final_review":
    case "planning":
      return "bg-indigo-50 text-indigo-700 ring-indigo-100";

    case "cancelled":
      return "bg-rose-50 text-rose-700 ring-rose-100";

    default:
      return "bg-slate-100 text-slate-600 ring-slate-200";
  }
};

const groupClass =
  "grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] items-start gap-x-6 gap-y-3";

// ======================================================
// SECTION HEADING
// ======================================================

function Heading({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <h3 className="flex min-w-0 items-center gap-2 border-b border-slate-200 pb-2 text-sm font-semibold text-slate-800">
      <span className="shrink-0 text-blue-600">{icon}</span>

      {children}
    </h3>
  );
}

// ======================================================
// VERTICAL STAGE SIDEBAR
// ======================================================

function StageSidebarFlow({
  stages,
  selectedId,
  disabled,
  onSelect,
  tr,
}: {
  stages: ProjectStage[];
  selectedId: string;
  disabled: boolean;
  onSelect: (stage: ProjectStage) => void;
  tr: Translate;
}) {
  const { t } = useTranslation();
  const completedCount = stages.filter(
    (stage) => stage.status === "completed",
  ).length;

  const completionPercentage = stages.length
    ? (completedCount / stages.length) * 100
    : 0;

  return (
    <div className="mx-auto w-full max-w-[240px] min-w-0">
      {/* STAGES COMPLETION INDICATOR */}

      <div className="mb-3 px-1">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-[10px] font-medium text-slate-500">
            {"Completed stages"}
          </span>

          <span
            dir="ltr"
            className="text-[11px] font-semibold tabular-nums text-emerald-600"
          >
            {completedCount}/{stages.length}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Completed stages"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(completionPercentage)}
          className="h-1.5 overflow-hidden rounded-full bg-slate-100"
        >
          <div
            className="h-full rounded-full bg-emerald-500 transition-[width] duration-300 motion-reduce:transition-none"
            style={{
              width: `${completionPercentage}%`,
            }}
          />
        </div>
      </div>

      {/* CONNECTED VERTICAL STAGES */}

      <div className="flex min-w-0 flex-col">
        {stages.map((stage, index) => {
          const selected = stage._id === selectedId;

          const done = stage.status === "completed";

          const active = stage.status === "in_progress";

          const skipped = stage.status === "skipped";

          const late = isStageOverdue(stage);

          const first = index === 0;

          const Icon = stageStyles[stage.status]?.icon || Layers3;

          // ============================================
          // ARROW GEOMETRY
          // ============================================

          const shape = first
            ? `
                M 2 2
                H 198
                V 88
                L 100 114
                L 2 88
                Z
              `
            : `
                M 2 2
                L 100 28
                L 198 2
                V 88
                L 100 114
                L 2 88
                Z
              `;

          // ============================================
          // STAGE BACKGROUND
          // ============================================

          const fill = active
            ? "fill-blue-600"
            : done
              ? "fill-emerald-50"
              : skipped
                ? "fill-amber-50"
                : "fill-slate-50";

          // ============================================
          // STAGE BORDER
          // ============================================

          const stroke = selected
            ? active
              ? "stroke-blue-900"
              : "stroke-blue-600"
            : late
              ? "stroke-rose-300"
              : active
                ? "stroke-blue-600"
                : done
                  ? "stroke-emerald-200"
                  : skipped
                    ? "stroke-amber-200"
                    : "stroke-slate-200";

          // ============================================
          // STAGE TITLE COLOR
          // ============================================

          const titleColor = active
            ? "text-white"
            : done
              ? "text-emerald-800"
              : skipped
                ? "text-amber-700"
                : selected
                  ? "text-blue-800"
                  : "text-slate-700";

          // ============================================
          // STAGE STATUS COLOR
          // ============================================

          const statusColor = active
            ? "text-blue-100"
            : done
              ? "text-emerald-600"
              : skipped
                ? "text-amber-700"
                : "text-slate-500";

          // ============================================
          // ICON BACKGROUND
          // ============================================

          const iconStyle = active
            ? "bg-white/15 text-white"
            : done
              ? "bg-emerald-100 text-emerald-600"
              : skipped
                ? "bg-amber-100 text-amber-600"
                : selected
                  ? "bg-blue-100 text-blue-600"
                  : "bg-slate-200/80 text-slate-500";

          const accessibleLabel = [
            `${index + 1}. ${stage.name}`,
            stageLabel(stage.status, tr),
            selected ? t("projectDetails.selectedStage") : "",
            late ? t("projectDetails.overdueWord") : "",
          ]
            .filter(Boolean)
            .join(" — ");

          return (
            <button
              key={stage._id}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              aria-label={accessibleLabel}
              title={accessibleLabel}
              onClick={() => onSelect(stage)}
              className={`
                group relative isolate block
                h-[116px] w-full min-w-0
                text-start outline-none
                transition-colors duration-200
                disabled:cursor-not-allowed

                ${
                  first
                    ? "[clip-path:polygon(0_0,100%_0,100%_76%,50%_100%,0_76%)]"
                    : "-mt-6 [clip-path:polygon(0_0,50%_23%,100%_0,100%_76%,50%_100%,0_76%)]"
                }
              `}
            >
              {/* ARROW BACKGROUND & BORDER */}

              <svg
                viewBox="0 0 200 116"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="
                  pointer-events-none
                  absolute inset-0
                  h-full w-full
                "
              >
                <path
                  d={shape}
                  vectorEffect="non-scaling-stroke"
                  strokeWidth={selected ? 2 : 1.25}
                  strokeLinejoin="round"
                  className={`
                    ${fill}
                    ${stroke}
                    transition-colors duration-200

                    ${
                      !disabled
                        ? "group-hover:stroke-blue-400 group-focus-visible:stroke-blue-700"
                        : ""
                    }
                  `}
                />
              </svg>

              {/* STAGE CONTENT */}

              <span
                className={`
                  absolute inset-x-3
                  flex min-w-0 items-center gap-2

                  ${first ? "top-3 bottom-[28px]" : "top-[28px] bottom-[28px]"}
                `}
              >
                {/* STAGE ICON */}

                <span
                  aria-hidden="true"
                  className={`
                    relative flex h-8 w-8 shrink-0
                    items-center justify-center
                    rounded-lg

                    ${iconStyle}
                  `}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.8} />
                </span>

                {/* STAGE NAME & STATUS */}

                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span
                    dir="auto"
                    className={`
                      line-clamp-2 min-w-0
                      text-start text-xs
                      font-semibold leading-[15px]
                      [overflow-wrap:anywhere]

                      ${titleColor}
                    `}
                  >
                    {stage.name || "—"}
                  </span>

                  <span
                    className={`
                      truncate text-[10px]
                      font-medium leading-[14px]

                      ${statusColor}
                    `}
                  >
                    {stageLabel(stage.status, tr)}
                  </span>

                  {late && (
                    <span
                      className={`
                        flex min-w-0 items-center gap-1
                        text-[10px] font-semibold leading-3

                        ${active ? "text-rose-100" : "text-rose-600"}
                      `}
                    >
                      <Clock className="h-3 w-3 shrink-0" />

                      <span className="truncate">{t("projectDetails.overdueWord")}</span>
                    </span>
                  )}
                </span>

                {/* SELECTED STAGE INDICATOR */}

                {selected && (
                  <span
                    aria-hidden="true"
                    className={`
                      flex h-3.5 w-3.5 shrink-0
                      items-center justify-center
                      rounded-full border

                      ${active ? "border-white/70" : "border-blue-500"}
                    `}
                  >
                    <span
                      className={`
                        h-1.5 w-1.5 rounded-full

                        ${active ? "bg-white" : "bg-blue-600"}
                      `}
                    />
                  </span>
                )}
              </span>

              {/* STAGE NUMBER */}

              <span
                dir="ltr"
                aria-hidden="true"
                className={`
                  absolute bottom-[11px] start-1/2
                  -translate-x-1/2
                  text-[10px] font-semibold
                  leading-none tabular-nums

                  ${
                    active
                      ? "text-blue-100"
                      : done
                        ? "text-emerald-500"
                        : skipped
                          ? "text-amber-600"
                          : "text-slate-400"
                  }
                `}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ======================================================
// MAIN PROJECT DETAILS COMPONENT
// ======================================================

export default function ProjectDetails() {
  const { projectId } = useParams<{
    projectId: string;
  }>();

  const [params, setParams] = useSearchParams();

  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const isArabic = locale.startsWith("ar");
  const tr: Translate = (key, en, ar) => t(key, { defaultValue: isArabic ? ar : en });
  const today = new Date();

  const [updateProjectStatus, { isLoading: isUpdatingProjectStatus }] =
    useUpdateMyProjectStatusMutation();

  const { projects, loading, error, refetch } = useProjects();

  const { toast } = useToast();

  // ====================================================
  // PROJECT DATA
  // ====================================================

  const project = (
    Array.isArray(projects) ? (projects as PortalProject[]) : []
  ).find((p) => p._id === projectId);

  // ====================================================
  // WORKSPACE TREE
  // ====================================================

  const treeQuery = useGetWorkspaceTreeQuery(undefined, {
    skip: !project || Boolean(error),
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

  const treeResponse: any = treeQuery.currentData;

  const tree = Array.isArray(treeResponse)
    ? treeResponse
    : arr(treeResponse?.data);

  // ====================================================
  // PROJECT STAGES
  // ====================================================

  const stages = project ? projectStages(project) : null;

  const selected =
    stages?.find((s) => s._id === params.get("stageId")) ||
    stages?.find((s) => s.status === "in_progress") ||
    stages?.find((s) => s.status === "not_started") ||
    stages?.[0];

  // ====================================================
  // ACTIVE SECTION
  // ====================================================

  const requestedSection = params.get("section") as Section;

  const section: Section = sections.includes(requestedSection)
    ? requestedSection
    : "execution";

  // ====================================================
  // STAGE CONTEXT
  // ====================================================

  const context =
    project && !treeQuery.isError && !error
      ? getStageContext(tree, project, selected)
      : null;

  const selectedIndex = stages?.findIndex((s) => s._id === selected?._id) ?? -1;

  const projectLocked = !project || isLocked(project);

  // ====================================================
  // PERMISSIONS
  // ====================================================

  const hasManagerAccess = (ctx: StageContext | null) =>
    Boolean(
      ctx &&
      ["owner", "manager"].includes(
        resolveEffectiveListRole({
          workspaceRole: ctx.workspace.role || ctx.workspace.workspaceRole,

          folderRole: ctx.folder.role || ctx.folder.folderRole,

          listRole: ctx.list.role || ctx.list.listRole,
        }),
      ),
    );

  const canEditProject = Boolean(project && !error && !projectLocked);

  // ====================================================
  // STAGE TRANSITION PLAN
  // ====================================================

  const plan = getTransitionPlan(stages, selected?._id);

  const sourceContext =
    project && plan && !treeQuery.isError
      ? getStageContext(tree, project, plan.source)
      : null;

  const nextContext =
    project && plan?.next && !treeQuery.isError
      ? getStageContext(tree, project, plan.next)
      : null;

  const stageBlocker = projectLocked
    ? t("projectDetails.blockers.readOnly")
    : error
      ? t("projectDetails.blockers.cannotVerify")
      : selected?.status === "completed" || selected?.status === "skipped"
        ? t("projectDetails.blockers.readOnly")
        : !plan
          ? t("projectDetails.blockers.onlyCurrent")
          : treeQuery.isError
            ? t("projectDetails.blockers.cannotLoadLists")
            : !sourceContext && treeQuery.isFetching
              ? t("projectDetails.blockers.checking")
              : !sourceContext
                ? t("projectDetails.blockers.noList")
                : !hasManagerAccess(sourceContext)
                  ? t("projectDetails.blockers.needManager")
                  : plan.next && !nextContext
                    ? t("projectDetails.blockers.nextNoList")
                    : plan.next && !hasManagerAccess(nextContext)
                      ? t("projectDetails.blockers.nextNeedManager")
                      : "";

  const canEditStage = Boolean(
    project && plan && sourceContext && !stageBlocker,
  );

  // ====================================================
  // COMPONENT STATE
  // ====================================================

  const [tasksBusy, setTasksBusy] = useState(false);

  const [tasksVersion, setTasksVersion] = useState(0);

  const onTasksChanged = useCallback(() => setTasksVersion((v) => v + 1), []);

  const [refreshing, setRefreshing] = useState(false);

  const [savingStatus, setSavingStatus] = useState(false);

  const [updateError, setUpdateError] = useState("");

  const [refreshVersion, setRefreshVersion] = useState(0);

  const requestBusy = useRef(false);

  const [stagePickerOpen, setStagePickerOpen] = useState(false);

  // ====================================================
  // SECTION NAVIGATION
  // ====================================================

  const chooseSection = (next: Section, stage?: ProjectStage) => {
    const q = new URLSearchParams(params);

    q.set("section", next);

    if (next !== "schedule") {
      q.delete("date");
    }

    if (stage) {
      q.set("stageId", stage._id);
    }

    setParams(q, {
      replace: section === next,
    });
  };

  const select = (stage: ProjectStage) => chooseSection("execution", stage);

  // ====================================================
  // REFRESH PROJECT
  // ====================================================

  const refreshProject = async () => {
    await refetch().unwrap();
  };

  const loadProjectForTransition = async (): Promise<PortalProject> => {
    const result = await refetch().unwrap();

    const fresh = result?.data?.find((p: PortalProject) => p._id === projectId);

    if (!fresh) {
      throw new Error(t("projectDetails.errors.projectNotFound"));
    }

    return fresh;
  };

  // ====================================================
  // REFRESH ALL PROJECT DATA
  // ====================================================

  const refresh = async () => {
    if (requestBusy.current) return;

    requestBusy.current = true;

    setRefreshing(true);

    try {
      await refreshProject();

      if (project && !error) {
        const result = await treeQuery.refetch();

        if (result.error) {
          throw result.error;
        }
      }
    } catch (e: any) {
      toast({
        title: t("projectDetails.toast.refreshFailed"),
        description: getApiErrorMessage(e),
        variant: "destructive",
      });
    } finally {
      setRefreshVersion((v) => v + 1);

      setRefreshing(false);

      requestBusy.current = false;
    }
  };

  // ====================================================
  // SAVE PROJECT OR STAGE STATUS
  // ====================================================

  const saveStatus = async (fn: () => Promise<unknown>) => {
    if (requestBusy.current) return;

    requestBusy.current = true;

    setSavingStatus(true);
    setUpdateError("");

    try {
      await fn();

      try {
        await refreshProject();

        setRefreshVersion((v) => v + 1);

        toast({
          title: t("projectDetails.toast.updated"),
        });
      } catch (error) {
        const message = t("projectDetails.toast.refreshAfter", { message: getApiErrorMessage(error) });

        setUpdateError(message);

        toast({
          title: t("projectDetails.toast.refreshFailed"),
          description: message,
          variant: "destructive",
        });
      }
    } catch (error) {
      const message = getApiErrorMessage(error);

      setUpdateError(message);

      console.error("Project update failed:", error);

      toast({
        title: t("projectDetails.toast.updateFailed"),
        description: message,
        variant: "destructive",
      });

      try {
        await refreshProject();
      } catch (refreshError) {
        console.error("Project refresh failed:", refreshError);
      }
    } finally {
      setSavingStatus(false);

      requestBusy.current = false;
    }
  };

  // ====================================================
  // PROJECT PROGRESS
  // ====================================================

  const value = project?.progress;

  const progress =
    value != null &&
    String(value).trim() !== "" &&
    Number.isFinite(Number(value))
      ? Math.max(0, Math.min(100, Number(value)))
      : null;

  const completed = stages?.filter((s) => s.status === "completed").length;

  const allStagesCompleted = hasCompletedExecution(stages);

  const skippedCount =
    stages?.filter((s) => s.status === "skipped").length ?? 0;

  // ====================================================
  // DELIVERY PERMISSION
  // ====================================================

  const canDeliverProject = Boolean(
    canEditProject && project?.status === "final_review" && allStagesCompleted,
  );

  const deliveryBusy =
    refreshing || savingStatus || tasksBusy || isUpdatingProjectStatus;

  // ====================================================
  // MARK PROJECT AS DELIVERED
  // ====================================================

  const markAsDelivered = async () => {
    if (!canDeliverProject || deliveryBusy || requestBusy.current) {
      return;
    }

    if (
      !window.confirm(
        t("projectDetails.deliverConfirm"),
      )
    ) {
      return;
    }

    await saveStatus(async () => {
      const fresh = await loadProjectForTransition();

      if (fresh.status === "delivered") {
        return;
      }

      if (
        fresh.status !== "final_review" ||
        !hasCompletedExecution(projectStages(fresh))
      ) {
        throw new Error(
          t("projectDetails.errors.notReady"),
        );
      }

      await updateProjectStatus({
        projectId: fresh._id,
        status: "delivered",
        previousStatus: fresh.status,
      }).unwrap();

      const updated = await loadProjectForTransition();

      if (updated.status !== "delivered") {
        throw new Error(
          t("projectDetails.errors.deliveryNotVerified"),
        );
      }
    });
  };

  // ====================================================
  // STAGE STATISTICS
  // ====================================================

  const lateStages = stages?.filter(isStageOverdue);

  const activeStages = stages?.filter((s) => s.status === "in_progress");

  const missingDue = stages?.filter(
    (s) => ["not_started", "in_progress"].includes(s.status) && !s.dueDate,
  );

  // ====================================================
  // PROJECT FOLDER
  // ====================================================

  const folder = tree.find(
    (w) => getId(w) === getId(project?.externalWorkspaceId),
  )?.folders;

  const accessibleFolder = arr(folder).find(
    (f) =>
      getId(f) === getId(project?.externalFolderId) &&
      (!f.projectId || getId(f.projectId) === project?._id),
  );

  const folderLink =
    project && accessibleFolder && !treeQuery.isError
      ? `/tasks?${new URLSearchParams({
          type: "folder",
          workspaceId: getId(project.externalWorkspaceId),
          folderId: getId(project.externalFolderId),
        })}`
      : null;

  const lateProject = project && !projectLocked && overdueDate(project.dueDate);

  // ====================================================
  // PROJECT NAVIGATION
  // ====================================================

  const nav = [
    {
      id: "overview" as const,
      icon: LayoutDashboard,
      label: t("projectDetails.tabs.overview"),
    },
    {
      id: "execution" as const,
      icon: Layers3,
      label: t("projectDetails.tabs.execution"),
    },
    {
      id: "schedule" as const,
      icon: CalendarDays,
      label: t("projectDetails.tabs.schedule"),
    },
    {
      id: "monitoring" as const,
      icon: Clock,
      label: t("projectDetails.tabs.monitoring"),
    },
  ];

  const duration = (days?: number) => (days == null ? "—" : t("projectDetails.days", { count: days }));

  // ====================================================
  // PROJECT STATUS EDITOR
  // ====================================================

  const projectStatusEditor =
    project && canEditProject ? (
      <StatusEditor
        key={`${project._id}-${project.status}`}
        value={project.status!}
        options={operational.map((status) => ({
          value: status,

          label: projectStatusLabel(status, tr),
        }))}
        label={t("projectDetails.opStatus")}
        disabled={
          refreshing || savingStatus || tasksBusy || isUpdatingProjectStatus
        }
        onSave={(next) =>
          saveStatus(async () => {
            await updateProjectStatus({
              projectId: project._id,
              status: next,
              previousStatus: project.status!,
            }).unwrap();

            const fresh = await loadProjectForTransition();

            if (fresh.status !== next) {
              throw new Error(
                t("projectDetails.statusMismatch"),
              );
            }
          })
        }
      />
    ) : null;

  // ====================================================
  // PROJECT DATES
  // ====================================================

  const projectDates = project ? (
    <dl>
      <Field label={t("projectDetails.f.start")} value={stageDate(project.startDate, locale)} />

      <Field
        label={t("projectDetails.f.deadline")}
        value={
          <span className={lateProject ? "text-rose-600" : ""}>
            {stageDate(project.dueDate, locale)}
          </span>
        }
      />

      <Field
        label={t("projectDetails.f.delivery")}
        value={stageDate(project.actualDeliveryDate, locale)}
      />

      <Field label={t("projectDetails.f.closed")} value={stageDate(project.closedAt, locale)} />
    </dl>
  ) : null;

  // ====================================================
  // PROJECT INFORMATION
  // ====================================================

  const projectInfo = project ? (
    <dl>
      <Field
        label={t("projectDetails.f.manager")}
        value={relationName(project.managerId) || "—"}
      />

      <Field label={t("projectDetails.f.client")} value={projectClient(project) || "—"} />

      <Field
        label={t("projectDetails.f.contract")}
        value={
          typeof project.contractId === "object"
            ? project.contractId?.number || project.contractId?.title || "—"
            : "—"
        }
      />

      <Field label={t("projectDetails.f.pipeline")} value={relationName(project.pipelineId) || "—"} />

      <Field
        label={t("projectDetails.f.owner")}
        value={relationName(project.ownerId) || "—"}
      />

      <Field
        label={t("projectDetails.f.clientStatus")}
        value={
          project.clientStatus
            ? t(`projectDetails.clientStatus.${project.clientStatus}`, { defaultValue: project.clientStatus })
            : "—"
        }
      />
    </dl>
  ) : null;

  // ====================================================
  // PROJECT DESCRIPTION
  // ====================================================

  const description = project?.description ? (
    <section className="min-w-0">
      <Heading icon={<Info className="h-4 w-4" />}>{t("projectDetails.descriptionLabel")}</Heading>

      <p
        dir="auto"
        className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-600 [overflow-wrap:anywhere]"
      >
        {project.description}
      </p>
    </section>
  ) : null;

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <>
      <main
        dir={isArabic ? "rtl" : "ltr"}
        className="w-full min-w-0 space-y-3 py-4 sm:py-5"
      >
        {/* ==============================================
            PAGE NAVIGATION
        ============================================== */}

        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Link to="/projects" className={outline}>
              <ArrowLeft className="rtl:rotate-180 h-4 w-4" />

              {t("projectDetails.back")}
            </Link>

            <ChevronRight className="rtl:rotate-180 h-3.5 w-3.5 shrink-0 text-slate-300" />

            <span className="min-w-0 truncate text-xs font-medium text-slate-500">
              {project?.number || t("projectDetails.detailsFallback")}
            </span>
          </div>

          <button
            type="button"
            className={outline}
            disabled={refreshing || savingStatus || loading}
            onClick={() => void refresh()}
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />

            {t("projectDetails.refresh")}
          </button>
        </div>

        {/* ==============================================
            UPDATE ERROR
        ============================================== */}

        {updateError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

            <div className="min-w-0 flex-1 break-words">
              <p className="font-semibold">{t("projectDetails.updateUnverified")}</p>

              <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                {updateError}
              </p>
            </div>

            <button
              type="button"
              className="shrink-0 underline"
              onClick={() => setUpdateError("")}
            >
              {t("projectDetails.dismiss")}
            </button>
          </div>
        )}

        {/* ==============================================
            PROJECT LOADING / ERROR STATES
        ============================================== */}

        {error ? (
          <PortalCard>
            <div
              role="alert"
              className="flex min-h-40 flex-col items-center justify-center gap-3 p-4 text-center text-sm text-rose-700"
            >
              <AlertCircle className="h-6 w-6" />

              {t("projectDetails.loadError")}

              <button
                type="button"
                disabled={refreshing}
                className={outline}
                onClick={() => void refresh()}
              >
                {t("projectDetails.retry")}
              </button>
            </div>
          </PortalCard>
        ) : loading && !project ? (
          <PortalCard>
            <div
              role="status"
              className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500"
            >
              <Loader2 className="h-5 w-5 animate-spin" />

              {t("projectDetails.loading")}
            </div>
          </PortalCard>
        ) : !project ? (
          <PortalCard>
            <div className="p-8 text-center text-sm text-slate-600">
              {t("projectDetails.notFound")}
            </div>
          </PortalCard>
        ) : (
          <>
            {/* ==========================================
                PROJECT COMMAND HEADER
            ========================================== */}

            <PortalCard>
              <div className="min-w-0">
                {/* PROJECT IDENTITY & ACTIONS */}

                <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-5">
                  {/* PROJECT IDENTITY */}

                  <div className="flex min-w-0 flex-[1_1_280px] items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50/80 text-blue-600">
                      <FolderKanban className="h-6 w-6" strokeWidth={1.7} />
                    </div>

                    <div className="min-w-0 flex-1">
                      {/* NUMBER & STATUS */}

                      <div className="mb-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        <span
                          dir="ltr"
                          className="text-[11px] font-medium tracking-wide text-slate-500"
                        >
                          {project.number || "—"}
                        </span>

                        <span className="h-3 w-px shrink-0 bg-slate-200" />

                        <span
                          className={`inline-flex max-w-full items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-semibold leading-5 ring-1 ring-inset ${statusColor(
                            project.status,
                          )}`}
                        >
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />

                          {projectStatusLabel(project.status, tr)}
                        </span>

                        {currentStageName(project) && (
                          <span
                            title={tr("projects.currentStage", "Current stage", "المرحلة الحالية")}
                            className="inline-flex max-w-full items-center rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold leading-5 text-slate-600 ring-1 ring-inset ring-slate-200"
                          >
                            <span className="truncate">{currentStageName(project)}</span>
                          </span>
                        )}
                      </div>

                      {/* PROJECT TITLE */}

                      <h1
                        dir="auto"
                        className="min-w-0 text-start text-lg font-semibold leading-7 tracking-tight text-slate-900 [overflow-wrap:anywhere] sm:text-xl"
                      >
                        {project.title || "—"}
                      </h1>

                      {/* CLIENT & MANAGER */}

                      <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5">
                        <div className="flex min-w-0 max-w-full items-center gap-1.5 text-[11px] leading-5">
                          <span className="shrink-0 text-slate-400">
                            {t("projectDetails.client")}:
                          </span>

                          <span
                            dir="auto"
                            className="min-w-0 font-medium text-slate-700 [overflow-wrap:anywhere]"
                          >
                            {projectClient(project) || "—"}
                          </span>
                        </div>

                        <div className="flex min-w-0 max-w-full items-center gap-1.5 text-[11px] leading-5">
                          <User
                            className="h-3.5 w-3.5 shrink-0 text-slate-400"
                            strokeWidth={1.8}
                          />

                          <span className="shrink-0 text-slate-400">
                            {t("projectDetails.manager")}:
                          </span>

                          <span
                            dir="auto"
                            className="min-w-0 font-medium text-slate-700 [overflow-wrap:anywhere]"
                          >
                            {relationName(project.managerId) || "—"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* PROJECT ACTIONS */}

                  {(canDeliverProject ||
                    (canEditProject && section !== "overview") ||
                    folderLink) && (
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      {/* CHANGE PROJECT STATUS */}

                      {canEditProject && section !== "overview" && (
                        <button
                          type="button"
                          disabled={refreshing || savingStatus}
                          onClick={() => chooseSection("overview")}
                          className="inline-flex min-h-9 w-auto shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {t("projectDetails.changeStatus")}
                        </button>
                      )}

                      {/* MARK AS DELIVERED */}

                      {canDeliverProject && (
                        <button
                          type="button"
                          disabled={deliveryBusy}
                          onClick={() => void markAsDelivered()}
                          className="inline-flex min-h-9 w-auto max-w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isUpdatingProjectStatus ? (
                            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                          ) : (
                            <PackageCheck className="h-4 w-4 shrink-0" />
                          )}

                          {t("projectDetails.markDelivered")}
                        </button>
                      )}

                      {/* PROJECT FOLDER */}

                      {folderLink && (
                        <Link
                          to={folderLink}
                          className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2 text-xs font-semibold text-blue-700 transition-colors hover:border-blue-200 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
                        >
                          <FolderKanban className="h-3.5 w-3.5 shrink-0" />

                          {t("projectDetails.folder")}

                          <ArrowUpRight className="rtl:-scale-x-100 h-3.5 w-3.5 shrink-0" />
                        </Link>
                      )}
                    </div>
                  )}
                </div>

                {/* ======================================
                    PROJECT PERFORMANCE STRIP
                ====================================== */}

                <div className="border-y border-slate-100 bg-slate-50/30 px-3 py-2 sm:px-4">
                  <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,145px),1fr))] gap-1">
                    {[
                      {
                        id: "progress",
                        label: t("projectDetails.m.progress"),

                        value: progress === null ? "—" : `${progress}%`,

                        Icon: LayoutDashboard,

                        color: "text-blue-700",

                        iconColor: "text-blue-500",

                        target: "overview" as const,
                      },

                      {
                        id: "completed",

                        label: t("projectDetails.m.completed"),

                        value: stages ? `${completed}/${stages.length}` : "—",

                        Icon: Layers3,

                        color: "text-emerald-700",

                        iconColor: "text-emerald-500",

                        target: "execution" as const,
                      },

                      {
                        id: "active",

                        label: t("projectDetails.m.active"),

                        value: activeStages?.length ?? "—",

                        Icon: Layers3,

                        color: activeStages?.length
                          ? "text-blue-700"
                          : "text-slate-700",

                        iconColor: activeStages?.length
                          ? "text-blue-500"
                          : "text-slate-400",

                        target: "execution" as const,

                        stage: activeStages?.[0],
                      },

                      {
                        id: "overdue",

                        label: t("projectDetails.m.overdue"),

                        value: lateStages?.length ?? "—",

                        Icon: Clock,

                        color: lateStages?.length
                          ? "text-rose-700"
                          : "text-slate-700",

                        iconColor: lateStages?.length
                          ? "text-rose-500"
                          : "text-slate-400",

                        target: "schedule" as const,
                      },

                      {
                        id: "deadline",

                        label: t("projectDetails.m.deadline"),

                        value: stageDate(project.dueDate, locale),

                        Icon: CalendarDays,

                        color: lateProject ? "text-rose-700" : "text-slate-800",

                        iconColor: lateProject
                          ? "text-rose-500"
                          : "text-slate-400",

                        target: "schedule" as const,
                      },
                    ].map((item) => {
                      const Icon = item.Icon;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={savingStatus}
                          onClick={() =>
                            chooseSection(
                              item.target,

                              "stage" in item ? item.stage : undefined,
                            )
                          }
                          className="group flex min-w-0 flex-col items-start rounded-lg px-3 py-2.5 text-start transition-colors duration-150 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {/* METRIC LABEL */}

                          <span className="flex min-w-0 w-full items-center gap-1.5">
                            <Icon
                              className={`h-3.5 w-3.5 shrink-0 ${item.iconColor}`}
                              strokeWidth={1.8}
                            />

                            <span className="min-w-0 flex-1 text-[11px] font-medium leading-4 text-slate-500 [overflow-wrap:anywhere]">
                              {item.label}
                            </span>
                          </span>

                          {/* METRIC VALUE */}

                          <span className="mt-2 flex min-w-0 w-full items-center justify-between gap-2">
                            <span
                              className={`min-w-0 font-semibold tabular-nums tracking-tight [overflow-wrap:anywhere] ${
                                item.id === "deadline"
                                  ? "text-sm leading-6"
                                  : "text-xl leading-6"
                              } ${item.color}`}
                            >
                              {item.value}
                            </span>

                            <ChevronRight className="rtl:rotate-180 h-3.5 w-3.5 shrink-0 text-slate-300 transition-colors group-hover:text-blue-500" />
                          </span>

                          {/* PROGRESS BARS */}

                          <span className="mt-2 block h-1 w-full">
                            {item.id === "progress" && progress !== null && (
                              <span
                                aria-hidden="true"
                                className="block h-full overflow-hidden rounded-full bg-blue-100"
                              >
                                <span
                                  className="block h-full rounded-full bg-blue-600 transition-[width] duration-300 motion-reduce:transition-none"
                                  style={{
                                    width: `${progress}%`,
                                  }}
                                />
                              </span>
                            )}

                            {item.id === "completed" &&
                              stages &&
                              stages.length > 0 && (
                                <span
                                  aria-hidden="true"
                                  className="block h-full overflow-hidden rounded-full bg-emerald-100"
                                >
                                  <span
                                    className="block h-full rounded-full bg-emerald-500 transition-[width] duration-300 motion-reduce:transition-none"
                                    style={{
                                      width: `${
                                        ((completed ?? 0) / stages.length) * 100
                                      }%`,
                                    }}
                                  />
                                </span>
                              )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ======================================
                    PROJECT COMPLETION STATE
                ====================================== */}

                {(allStagesCompleted || project.status === "delivered") && (
                  <div
                    role="status"
                    className="flex min-w-0 items-start gap-2.5 border-b border-slate-100 px-4 py-3 sm:px-5"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      {project.status === "delivered" ? (
                        <PackageCheck className="h-4 w-4" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold leading-5 text-slate-800">
                        {project.status === "delivered"
                          ? t("projectDetails.done.delivered")
                          : skippedCount
                            ? t("projectDetails.done.required")
                            : t("projectDetails.done.all")}
                      </p>

                      <p className="text-[11px] leading-4 text-slate-500">
                        {project.status === "delivered"
                          ? project.actualDeliveryDate
                            ? t("projectDetails.done.deliveredOn", { date: stageDate(project.actualDeliveryDate, locale) })
                            : t("projectDetails.done.marked")
                          : canDeliverProject
                            ? t("projectDetails.done.review")
                            : t("projectDetails.done.none")}

                        {skippedCount > 0 &&
                        allStagesCompleted &&
                        project.status !== "delivered"
                          ? " " + t("projectDetails.done.skipped", { count: skippedCount })
                          : ""}
                      </p>
                    </div>
                  </div>
                )}

                {/* ======================================
                    EXISTING ATTENTION INDICATORS
                ====================================== */}

                {(lateProject ||
                  Boolean(lateStages?.length) ||
                  Boolean(missingDue?.length) ||
                  projectLocked) && (
                  <div className="min-w-0 space-y-1.5 border-b border-slate-100 px-4 py-2.5 sm:px-5">
                    {(lateProject ||
                      Boolean(lateStages?.length) ||
                      Boolean(missingDue?.length)) && (
                      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
                        <div className="flex min-w-0 flex-[1_1_200px] flex-wrap items-center gap-x-4 gap-y-1.5">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                              lateProject || lateStages?.length
                                ? "bg-rose-50 text-rose-600"
                                : "bg-amber-50 text-amber-600"
                            }`}
                          >
                            <AlertCircle className="h-3.5 w-3.5" />
                          </span>

                          {lateProject && (
                            <button
                              type="button"
                              disabled={savingStatus}
                              onClick={() => chooseSection("schedule")}
                              className="text-start text-[11px] font-medium leading-5 text-rose-700 hover:underline disabled:opacity-50"
                            >
                              {t("projectDetails.late.project")}
                            </button>
                          )}

                          {Boolean(lateStages?.length) && (
                            <button
                              type="button"
                              disabled={savingStatus}
                              onClick={() => chooseSection("schedule")}
                              className="inline-flex min-w-0 items-center gap-1.5 text-start text-[11px] font-medium leading-5 text-rose-700 hover:underline disabled:opacity-50"
                            >
                              <span className="font-semibold tabular-nums">
                                {lateStages?.length}
                              </span>

                              {t("projectDetails.late.stages")}
                            </button>
                          )}

                          {Boolean(missingDue?.length) && (
                            <button
                              type="button"
                              disabled={savingStatus}
                              onClick={() => chooseSection("schedule")}
                              className="inline-flex min-w-0 items-center gap-1.5 text-start text-[11px] font-medium leading-5 text-amber-700 hover:underline disabled:opacity-50"
                            >
                              <span className="font-semibold tabular-nums">
                                {missingDue?.length}
                              </span>

                              {t("projectDetails.late.noDue")}
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={savingStatus}
                          onClick={() => chooseSection("schedule")}
                          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-blue-700 disabled:opacity-50"
                        >
                          {t("projectDetails.late.review")}

                          <ChevronRight className="rtl:rotate-180 h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    {projectLocked && (
                      <div className="flex min-w-0 items-center gap-2 px-1 py-1 text-[11px] leading-5 text-slate-500">
                        <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />

                        <span>{t("projectDetails.readOnlyProject")}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* ======================================
                    PROJECT SECTION NAVIGATION
                ====================================== */}

                <nav
                  aria-label={t("projectDetails.ariaSections")}
                  className="flex min-w-0 flex-wrap items-center gap-1.5 px-3 py-2 sm:px-4"
                >
                  {nav.map((item) => {
                    const isActive = section === item.id;

                    const Icon = item.icon;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={isActive ? "page" : undefined}
                        disabled={savingStatus}
                        onClick={() => chooseSection(item.id)}
                        className={`group relative inline-flex min-h-10 min-w-0 flex-[1_1_115px] items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs leading-5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none ${
                          isActive
                            ? "bg-blue-50 font-semibold text-blue-700"
                            : "font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive
                              ? "text-blue-600"
                              : "text-slate-400 group-hover:text-slate-600"
                          }`}
                          strokeWidth={isActive ? 2 : 1.8}
                        />

                        <span className="min-w-0 text-center [overflow-wrap:anywhere]">
                          {item.label}
                        </span>

                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-x-3 bottom-0 h-0.5 rounded-t-full bg-blue-600"
                          />
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
            </PortalCard>

            {/* ==========================================
                EXECUTION SECTION
            ========================================== */}

            {section === "execution" && (
              <div
                className="min-w-0"
                style={{
                  containerType: "inline-size",

                  containerName: "project-execution-workspace",
                }}
              >
                <style>{`
                  .execution-workspace {
                    display: grid;
                    grid-template-columns: minmax(0, 1fr);
                    gap: 12px;
                    align-items: start;
                  }

                  .execution-sidebar-map[data-open="false"] {
                    display: none;
                  }

                  @container project-execution-workspace (min-width: 900px) {
                    .execution-workspace {
                      grid-template-columns: 208px minmax(0, 1fr);
                    }

                    .execution-mobile-picker {
                      display: none;
                    }

                    .execution-sidebar-map[data-open] {
                      display: block;
                    }
                  }

                  @container project-execution-workspace (min-width: 1200px) {
                    .execution-workspace {
                      grid-template-columns: 232px minmax(0, 1fr);
                      gap: 16px;
                    }
                  }
                `}</style>

                <div className="execution-workspace min-w-0">
                  {/* ==================================
                      STAGE NAVIGATION
                  ================================== */}

                  <aside
                    className="min-w-0 self-start bg-transparent"
                    aria-label={t("projectDetails.ariaStages")}
                  >
                    <div className="flex min-w-0 items-center gap-2 px-1 pb-3 pt-1">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center text-blue-600">
                        <Layers3 className="h-4 w-4" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <h2 className="text-sm font-semibold leading-5 text-slate-900">
                          {t("projectDetails.stagesTitle")}
                        </h2>

                        {stages && stages.length > 0 && (
                          <p className="text-[11px] leading-4 text-slate-500">
                            <bdi
                              dir="ltr"
                              className="font-semibold tabular-nums text-emerald-700"
                            >
                              {completed}/{stages.length}
                            </bdi>{" "}
                            {t("projectDetails.completedWord")}
                          </p>
                        )}
                      </div>
                    </div>

                    {stages && stages.length > 0 && selected ? (
                      <>
                        {/* MOBILE STAGE PICKER */}

                        <div className="execution-mobile-picker flex min-w-0 flex-wrap items-center gap-2 px-1 pb-3">
                          <select
                            value={selected._id}
                            disabled={savingStatus}
                            aria-label={t("projectDetails.ariaSelect")}
                            onChange={(event) => {
                              const stage = stages.find(
                                (s) => s._id === event.target.value,
                              );

                              if (stage && !savingStatus) {
                                select(stage);
                              }
                            }}
                            className="h-10 min-w-0 flex-[1_1_160px] rounded-lg border border-blue-200 bg-blue-50/50 px-2.5 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-blue-300 disabled:opacity-60"
                          >
                            {stages.map((stage, index) => (
                              <option key={stage._id} value={stage._id}>
                                {index + 1}. {stage.name}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            className={outline}
                            aria-expanded={stagePickerOpen}
                            onClick={() => setStagePickerOpen((v) => !v)}
                          >
                            {stagePickerOpen ? t("projectDetails.hideStages") : t("projectDetails.showStages")}

                            <ChevronRight
                              className={`h-3.5 w-3.5 shrink-0 ${
                                stagePickerOpen ? "-rotate-90" : "rotate-90"
                              }`}
                            />
                          </button>
                        </div>

                        {/* VERTICAL STAGES */}

                        <div
                          className="execution-sidebar-map min-w-0 px-1 pb-2"
                          data-open={String(stagePickerOpen)}
                        >
                          <StageSidebarFlow
                            stages={stages}
                            selectedId={selected._id}
                            disabled={savingStatus}
                            onSelect={(stage) => {
                              if (!savingStatus) {
                                select(stage);

                                setStagePickerOpen(false);
                              }
                            }}
                            tr={tr}
                          />
                        </div>
                      </>
                    ) : (
                      <p className="px-1 py-3 text-xs leading-5 text-slate-500">
                        {stages === null
                          ? t("projectDetails.stageUnavailable") : t("projectDetails.noStages")}
                      </p>
                    )}
                  </aside>

                  {/* ==================================
                      SELECTED STAGE & TASKS
                  ================================== */}

                  <div className="min-w-0 space-y-3">
                    {selected ? (
                      <>
                        <PortalCard>
                          <div className="min-w-0 px-3.5 py-3 sm:px-4">
                            <div className="flex min-w-0 flex-wrap items-start justify-between gap-2.5">
                              <div className="min-w-0 flex-[1_1_180px]">
                                <p className="text-[10px] font-medium leading-4 text-slate-500">
                                  {t("projectDetails.selectedStage")}

                                  {" · "}

                                  <bdi dir="ltr" className="tabular-nums">
                                    {selectedIndex + 1}/{stages?.length}
                                  </bdi>
                                </p>

                                <h2
                                  dir="auto"
                                  className="mt-0.5 text-start text-base font-semibold leading-6 text-slate-900 [overflow-wrap:anywhere] sm:text-lg"
                                >
                                  {selected.name}
                                </h2>
                              </div>

                              <StageBadge status={selected.status} tr={tr} />
                            </div>

                            {/* STAGE MAIN DATES */}

                            <dl className="mt-3 grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,135px),1fr))] gap-x-4 gap-y-2 border-t border-slate-100 pt-3">
                              {[
                                {
                                  label: t("projectDetails.startDate"),

                                  value: stageDate(selected.startDate, locale),

                                  Icon: CalendarDays,

                                  late: false,
                                },

                                {
                                  label: t("projectDetails.dueDate"),

                                  value: stageDate(selected.dueDate, locale),

                                  Icon: Flag,

                                  late: isStageOverdue(selected),
                                },

                                {
                                  label: t("projectDetails.expected"),

                                  value: duration(selected.expectedDuration),

                                  Icon: Clock,

                                  late: false,
                                },
                              ].map(({ label, value, Icon, late }) => (
                                <div
                                  key={label}
                                  className="flex min-w-0 items-start gap-2"
                                >
                                  <Icon
                                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                                      late ? "text-rose-500" : "text-slate-400"
                                    }`}
                                  />

                                  <div className="min-w-0 flex-1">
                                    <dt className="text-[11px] leading-4 text-slate-500">
                                      {label}
                                    </dt>

                                    <dd
                                      className={`mt-0.5 text-xs font-semibold leading-5 [overflow-wrap:anywhere] ${
                                        late
                                          ? "text-rose-700"
                                          : "text-slate-800"
                                      }`}
                                    >
                                      {value}
                                    </dd>

                                    {late && (
                                      <p className="text-[10px] font-medium text-rose-700">
                                        {t("projectDetails.overdueWord")}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </dl>

                            {!selected.dueDate &&
                              ["not_started", "in_progress"].includes(
                                selected.status,
                              ) && (
                                <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-5 text-amber-700">
                                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />

                                  {t("projectDetails.noStageDeadline")}
                                </p>
                              )}
                          </div>

                          {/* ==================================
                              STAGE TRANSITION
                          ================================== */}

                          <div className="min-w-0 border-t border-slate-100 px-3.5 sm:px-4">
                            {selected.status === "completed" ? (
                              <div
                                role="status"
                                className="flex min-w-0 items-center gap-2 border-b border-slate-100 py-3"
                              >
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />

                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-emerald-700">
                                    {t("projectDetails.stageCompleted")}
                                  </p>

                                  <p className="text-[11px] leading-4 text-slate-500">
                                    {selected.completedAt
                                      ? t("projectDetails.completedOn", { date: stageDate(selected.completedAt, locale) })
                                      : t("projectDetails.stageComplete")}

                                    {" " + t("projectDetails.blockers.readOnly")}
                                  </p>
                                </div>
                              </div>
                            ) : selected.status === "skipped" ? (
                              <p
                                role="status"
                                className="flex items-center gap-2 border-b border-slate-100 py-3 text-xs text-slate-500"
                              >
                                <Lock className="h-3.5 w-3.5 shrink-0" />
                                {t("projectDetails.stageSkipped")}
                              </p>
                            ) : canEditStage && plan && sourceContext ? (
                              <div className="[&_button.w-full]:w-auto [&_button.w-full]:max-w-full">
                                <StageTransition
                                  key={`${project._id}-${selected._id}-${plan.mode}`}
                                  projectId={project._id}
                                  selectedId={selected._id}
                                  plan={plan}
                                  listId={getId(sourceContext.list)}
                                  disabled={
                                    refreshing ||
                                    savingStatus ||
                                    tasksBusy ||
                                    treeQuery.isFetching
                                  }
                                  refreshVersion={refreshVersion + tasksVersion}
                                  loadProject={loadProjectForTransition}
                                  run={saveStatus}
                                  onSelect={select}
                                />
                              </div>
                            ) : (
                              <div className="space-y-2 border-b border-slate-100 py-3">
                                <p
                                  role="status"
                                  className="flex items-start gap-1.5 text-xs leading-5 text-slate-500"
                                >
                                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />

                                  {stageBlocker ||
                                    t("projectDetails.cannotReady")}
                                </p>

                                <button
                                  type="button"
                                  disabled
                                  className="inline-flex min-h-9 w-auto max-w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white opacity-50"
                                >
                                  <span>
                                    {plan?.mode === "resume"
                                      ? t("projectDetails.startNext")
                                      : selectedIndex ===
                                          (stages?.length ?? 0) - 1
                                        ? t("projectDetails.completeFinal")
                                        : t("projectDetails.completeAdvance")}
                                  </span>

                                  <ArrowRight className="rtl:rotate-180 h-4 w-4 shrink-0" />
                                </button>
                              </div>
                            )}

                            {/* MORE STAGE DETAILS */}

                            <details
                              key={`details-${selected._id}`}
                              className="group min-w-0"
                            >
                              <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 text-xs font-medium text-slate-600 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 [&::-webkit-details-marker]:hidden">
                                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-open:rotate-90" />

                                {t("projectDetails.moreDetails")}
                              </summary>

                              <dl className="pb-2">
                                <Field
                                  label={t("projectDetails.maxDuration")}
                                  value={duration(selected.maxDurationDays)}
                                />

                                <Field
                                  label={t("projectDetails.completedAt")}
                                  value={stageDate(
                                    selected.completedAt,
                                    locale,
                                  )}
                                />

                                <Field
                                  label={t("projectDetails.descriptionLabel")}
                                  value={
                                    <span
                                      dir="auto"
                                      className="whitespace-pre-wrap"
                                    >
                                      {selected.description || "—"}
                                    </span>
                                  }
                                />
                              </dl>
                            </details>
                          </div>
                        </PortalCard>

                        {/* ==============================
                            PROJECT STAGE TASKS
                        ============================== */}

                        <div className="min-w-0">
                          {context ? (
                            <ProjectStageTasks
                              key={`${project._id}-${selected._id}-${getId(context.list)}`}
                              context={context}
                              locked={
                                projectLocked ||
                                selected.status !== "in_progress" ||
                                savingStatus
                              }
                              onTasksChanged={onTasksChanged}
                              onBusyChange={setTasksBusy}
                              tr={tr}
                              locale={locale}
                              refreshVersion={refreshVersion}
                            />
                          ) : (
                            <PortalCard>
                              <div className="flex flex-wrap items-center gap-2 p-4 text-xs text-slate-600">
                                {treeQuery.isLoading || treeQuery.isFetching ? (
                                  <>
                                    <Loader2 className="h-4 w-4 animate-spin" />

                                    {t("projectDetails.loading")}
                                  </>
                                ) : (
                                  <>
                                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />

                                    {treeQuery.isError
                                      ? t("projectDetails.taskAccess")
                                      : !getId(selected.externalListId)
                                        ? t("projectDetails.noList")
                                        : t("projectDetails.listUnavailable")}

                                    {treeQuery.isError && (
                                      <button
                                        type="button"
                                        className={outline}
                                        onClick={() => void treeQuery.refetch()}
                                      >
                                        {t("projectDetails.retry")}
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>
                            </PortalCard>
                          )}
                        </div>
                      </>
                    ) : (
                      <PortalCard>
                        <div className="flex min-h-32 items-center justify-center gap-2 p-4 text-center text-xs text-slate-500">
                          <Layers3 className="h-5 w-5 shrink-0 text-slate-400" />

                          {t("projectDetails.noStageManage")}
                        </div>
                      </PortalCard>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ==========================================
                PROJECT MONITORING SECTION

                Read-only execution time monitoring.
            ========================================== */}

            {section === "monitoring" && project && (
              <ProjectMonitoring
                key={`${project._id}-${refreshVersion}-${tasksVersion}`}
                projectId={project._id}
              />
            )}

            {/* ==========================================
                PROJECT OVERVIEW SECTION
            ========================================== */}

            {section === "overview" && (
              <PortalCard>
                <div className="space-y-4 p-3 sm:p-4">
                  <Heading icon={<LayoutDashboard className="h-4 w-4" />}>
                    {t("projectDetails.overview")}
                  </Heading>

                  <div className={groupClass}>
                    <section className="min-w-0">
                      <Heading icon={<User className="h-4 w-4" />}>
                        {t("projectDetails.info")}
                      </Heading>

                      {projectInfo}
                    </section>

                    <section className="min-w-0">
                      <Heading icon={<CalendarDays className="h-4 w-4" />}>
                        {t("projectDetails.keyDates")}
                      </Heading>

                      {projectDates}
                    </section>
                  </div>

                  {projectStatusEditor ||
                    (!projectLocked && (
                      <p className="text-xs text-slate-500">
                        {t("projectDetails.noStatusEdit")}
                      </p>
                    ))}

                  {description}

                  <button
                    type="button"
                    className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700"
                    onClick={() =>
                      chooseSection("execution", activeStages?.[0])
                    }
                  >
                    {projectLocked || allStagesCompleted
                      ? t("projectDetails.viewExec") : t("projectDetails.manageExec")}

                    <ChevronRight className="rtl:rotate-180 h-4 w-4" />
                  </button>
                </div>
              </PortalCard>
            )}

            {/* ==========================================
                PROJECT SCHEDULE SECTION
            ========================================== */}

            {section === "schedule" && (
              <PortalCard>
                <div className="space-y-4 p-3 sm:p-4">
                  <Heading icon={<CalendarDays className="h-4 w-4" />}>
                    {t("projectDetails.schedule")}
                  </Heading>

                  {projectDates}

                  <div className="space-y-2">
                    <Heading icon={<Flag className="h-4 w-4" />}>
                      {t("projectDetails.stageSchedule")}
                    </Heading>

                    {stages === null ? (
                      <p className="text-xs text-amber-700">
                        {t("projectDetails.stageUnavailable")}
                      </p>
                    ) : !stages.length ? (
                      <p className="text-xs text-slate-500">
                        {t("projectDetails.noStages")}
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                        {[...stages]
                          .sort(
                            (a, b) =>
                              Number(isStageOverdue(b)) -
                                Number(isStageOverdue(a)) || a.order - b.order,
                          )
                          .map((s) => (
                            <button
                              key={s._id}
                              type="button"
                              onClick={() => select(s)}
                              className="flex w-full min-w-0 flex-wrap items-center gap-2 px-3 py-2.5 text-start hover:bg-blue-50/40 focus-visible:ring-2 focus-visible:ring-blue-300"
                            >
                              <div className="min-w-0 flex-[1_1_160px]">
                                <p className="text-xs font-semibold text-slate-800 [overflow-wrap:anywhere]">
                                  {s.name}
                                </p>

                                <p className="mt-1 text-[11px] text-slate-500">
                                  {stageDate(s.startDate, locale)} –{" "}
                                  {stageDate(s.dueDate, locale)}
                                </p>
                              </div>

                              <StageBadge status={s.status} tr={tr} />

                              <span
                                className={`text-[11px] ${
                                  isStageOverdue(s)
                                    ? "font-medium text-rose-600"
                                    : "text-slate-500"
                                }`}
                              >
                                {isStageOverdue(s)
                                  ? t("projectDetails.overdueWord") : !s.dueDate ? t("projectDetails.noDeadline") : duration(s.expectedDuration)}
                              </span>

                              <ChevronRight className="rtl:rotate-180 h-4 w-4 shrink-0 text-slate-400" />
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              </PortalCard>
            )}
          </>
        )}
      </main>
    </>
  );
}
