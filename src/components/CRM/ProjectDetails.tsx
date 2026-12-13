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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { STATUS_DOT } from "@/components/projects/projectMeta";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import { deadlineOf } from "@/components/projects/ProjectCard";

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
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-label font-semibold text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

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
    <div className="grid min-w-0 grid-cols-[minmax(0,42%)_minmax(0,1fr)] gap-3 border-b border-slate-200/70 px-1 py-3 last:border-b-0">
      <dt className="text-label text-slate-500 [overflow-wrap:anywhere]">
        {label}
      </dt>

      <dd className="min-w-0 text-start text-body font-medium text-slate-800 [overflow-wrap:anywhere]">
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
  const [open, setOpen] = useState(false);
  const [next, setNext] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const close = () => {
    if (saving) return;
    setOpen(false);
    setNext(null);
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="inline-flex min-h-10 items-center justify-center rounded-full bg-white px-4 text-label font-semibold text-foreground transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t("projectDetails.changeStatus")}
      </button>

      <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : close())}>
        <DialogContent className="max-w-sm rounded-[28px] p-6">
          <DialogHeader>
            <DialogTitle className="text-section font-semibold">{label}</DialogTitle>
          </DialogHeader>

          <div className="space-y-1.5">
            {options.map((option) => {
              const current = option.value === value;
              const picked = next === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={current || saving}
                  onClick={() => setNext(option.value)}
                  className={`flex min-h-11 w-full items-center gap-3 rounded-2xl px-4 text-start text-body font-semibold transition ${
                    picked
                      ? "bg-primary text-white"
                      : current
                        ? "bg-slate-100 text-slate-500"
                        : "text-foreground hover:bg-slate-100"
                  }`}
                >
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${picked ? "bg-white" : STATUS_DOT[option.value] || "bg-slate-300"}`} />
                  <span className="min-w-0 flex-1">{option.label}</span>
                  {current && (
                    <span className="text-caption font-medium">{t("projectDetails.statusCurrent")}</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={close}
              className="min-h-10 rounded-full bg-slate-100 px-4 text-label font-semibold text-foreground hover:bg-slate-200 disabled:opacity-50"
            >
              {t("projectDetails.cancel")}
            </button>

            <button
              type="button"
              disabled={!next || saving}
              onClick={async () => {
                if (!next) return;
                setSaving(true);
                try {
                  await onSave(next);
                  setOpen(false);
                  setNext(null);
                } finally {
                  setSaving(false);
                }
              }}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 text-label font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {t("projectDetails.statusApply")}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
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
    <h3 className="flex min-w-0 items-center gap-2.5 text-section font-semibold text-foreground">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-primary">
        {icon}
      </span>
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
          <span className="text-caption font-medium text-slate-500">
            {"Completed stages"}
          </span>

          <span
            dir="ltr"
            className="text-caption font-semibold tabular-nums text-emerald-600"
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
                      text-start text-label
                      font-semibold leading-[15px]
                      [overflow-wrap:anywhere]

                      ${titleColor}
                    `}
                  >
                    {stage.name || "—"}
                  </span>

                  <span
                    className={`
                      truncate text-caption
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
                        text-caption font-semibold leading-3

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
                  text-caption font-semibold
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
    <section className="rounded-[28px] bg-white/75 p-5 sm:p-6">
      <Heading icon={<Info className="h-4 w-4" />}>
        {t("projectDetails.descriptionLabel")}
      </Heading>

      <p dir="auto" className="mt-4 whitespace-pre-line text-body text-slate-700 [overflow-wrap:anywhere]">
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

            <span className="min-w-0 truncate text-label font-medium text-slate-500">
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
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-label leading-5 text-rose-700"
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
          <PortalCard className="rounded-[28px] border-0 bg-white/75 shadow-none">
            <div
              role="alert"
              className="flex min-h-40 flex-col items-center justify-center gap-3 p-4 text-center text-body text-rose-700"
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
          <PortalCard className="rounded-[28px] border-0 bg-white/75 shadow-none">
            <div
              role="status"
              className="flex items-center justify-center gap-2 py-16 text-body text-slate-500"
            >
              <Loader2 className="h-5 w-5 animate-spin" />

              {t("projectDetails.loading")}
            </div>
          </PortalCard>
        ) : !project ? (
          <PortalCard className="rounded-[28px] border-0 bg-white/75 shadow-none">
            <div className="p-8 text-center text-body text-slate-600">
              {t("projectDetails.notFound")}
            </div>
          </PortalCard>
        ) : (
          <>
            {/* ==========================================
                PROJECT HEADER: what it is, how it is going, what to do
            ========================================== */}

            <section className="rounded-[28px] bg-white/75 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span dir="ltr" className="text-label font-semibold text-slate-500">
                      {project.number || "—"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-semibold ring-1 ${statusColor(
                        project.status,
                      )}`}
                    >
                      {projectStatusLabel(project.status, tr)}
                    </span>
                    {currentStageName(project) && (
                      <span
                        title={tr("projects.currentStage", "Current stage", "المرحلة الحالية")}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-caption font-semibold text-slate-600"
                      >
                        <Layers3 className="h-3.5 w-3.5 shrink-0" />
                        <bdi className="truncate">{currentStageName(project)}</bdi>
                      </span>
                    )}
                  </div>

                  <h1
                    dir={isArabic ? "rtl" : "ltr"}
                    className="mt-3 text-start text-[1.625rem] font-semibold leading-snug sm:text-[1.875rem] text-foreground [overflow-wrap:anywhere]"
                  >
                    {project.title || "—"}
                  </h1>

                  <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-body text-slate-600">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="text-slate-400">{t("projectDetails.client")}:</span>
                      <bdi className="font-medium text-foreground">{projectClient(project) || "—"}</bdi>
                    </span>
                    <span className="flex min-w-0 items-center gap-2">
                      <PersonAvatar
                        name={relationName(project.managerId)}
                        image={(project.managerId as any)?.profileImage}
                        className="h-7 w-7"
                      />
                      <span className="text-slate-400">{t("projectDetails.manager")}:</span>
                      <bdi className="font-medium text-foreground">{relationName(project.managerId) || "—"}</bdi>
                    </span>
                  </div>
                </div>

                {(canDeliverProject || Boolean(projectStatusEditor) || folderLink) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {canDeliverProject && (
                      <button
                        type="button"
                        disabled={deliveryBusy}
                        onClick={() => void markAsDelivered()}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-4 text-label font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isUpdatingProjectStatus ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <PackageCheck className="h-4 w-4" />
                        )}
                        {t("projectDetails.markDelivered")}
                      </button>
                    )}
                    {projectStatusEditor}
                                        {folderLink && (
                      <Link
                        to={folderLink}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-label font-semibold text-foreground transition hover:bg-slate-100"
                      >
                        <FolderKanban className="h-4 w-4" />
                        {t("projectDetails.folder")}
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" />
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {/* PROGRESS + DEADLINE */}
              {(() => {
                const deadline = deadlineOf(project as any, today, t);
                return (
                  <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                    <div>
                      <div className="mb-1.5 flex items-baseline justify-between gap-3">
                        <span className="text-label font-semibold text-slate-500">
                          {t("projectDetails.m.progress")}
                        </span>
                        <span dir="ltr" className="text-section font-semibold tabular-nums text-primary">
                          {progress === null ? "—" : `${progress}%`}
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={progress ?? 0}
                        className="h-2 overflow-hidden rounded-full bg-slate-200/70"
                      >
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${progress ?? 0}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-body sm:justify-end">
                      <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className={`font-semibold ${deadline.tone}`}>{deadline.text}</span>
                      {project.dueDate && (
                        <span className="text-slate-400">· {stageDate(project.dueDate, locale)}</span>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* DONE / DELIVERED */}
              {(allStagesCompleted || project.status === "delivered") && (
                <div
                  role="status"
                  className="mt-4 flex items-start gap-3 rounded-2xl bg-emerald-50 p-3.5 text-emerald-800"
                >
                  {project.status === "delivered" ? (
                    <PackageCheck className="mt-0.5 h-5 w-5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-label font-semibold">
                      {project.status === "delivered"
                        ? t("projectDetails.done.delivered")
                        : skippedCount
                          ? t("projectDetails.done.required")
                          : t("projectDetails.done.all")}
                    </p>
                    <p className="mt-0.5 text-caption text-emerald-700">
                      {project.status === "delivered"
                        ? project.actualDeliveryDate
                          ? t("projectDetails.done.deliveredOn", {
                              date: stageDate(project.actualDeliveryDate, locale),
                            })
                          : t("projectDetails.done.marked")
                        : canDeliverProject
                          ? t("projectDetails.done.review")
                          : t("projectDetails.done.none")}
                      {skippedCount > 0 && allStagesCompleted && project.status !== "delivered"
                        ? " " + t("projectDetails.done.skipped", { count: skippedCount })
                        : ""}
                    </p>
                  </div>
                </div>
              )}

              {/* NEEDS ATTENTION */}
              {(Boolean(lateStages?.length) || Boolean(missingDue?.length)) && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {Boolean(lateStages?.length) && (
                    <button
                      type="button"
                      disabled={savingStatus}
                      onClick={() => chooseSection("schedule")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-caption font-semibold text-red-700 hover:bg-red-100"
                    >
                      <bdi>{lateStages?.length}</bdi> {t("projectDetails.late.stages")}
                    </button>
                  )}
                  {Boolean(missingDue?.length) && (
                    <button
                      type="button"
                      disabled={savingStatus}
                      onClick={() => chooseSection("schedule")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-caption font-semibold text-amber-700 hover:bg-amber-100"
                    >
                      <bdi>{missingDue?.length}</bdi> {t("projectDetails.late.noDue")}
                    </button>
                  )}
                </div>
              )}

              {projectLocked && (
                <p className="mt-4 flex items-center gap-2 text-caption text-slate-500">
                  <Lock className="h-3.5 w-3.5" />
                  {t("projectDetails.readOnlyProject")}
                </p>
              )}
            </section>

            {/* ==========================================
                SECTION TABS
            ========================================== */}

            <nav
              aria-label={t("projectDetails.ariaSections")}
              className="flex gap-1 overflow-x-auto rounded-full bg-white/75 p-1.5"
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
                    className={`flex min-h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-label font-semibold transition disabled:opacity-50 ${
                      isActive
                        ? "bg-primary text-white"
                        : "text-slate-600 hover:bg-white"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </nav>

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
                        <h2 className="text-body font-semibold leading-5 text-slate-900">
                          {t("projectDetails.stagesTitle")}
                        </h2>

                        {stages && stages.length > 0 && (
                          <p className="text-caption leading-4 text-slate-500">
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
                            className="h-10 min-w-0 flex-[1_1_160px] rounded-lg border border-blue-200 bg-blue-50/50 px-2.5 text-label font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-blue-300 disabled:opacity-60"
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
                      <p className="px-1 py-3 text-label leading-5 text-slate-500">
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
                        <PortalCard className="rounded-[28px] border-0 bg-white/75 shadow-none">
                          <div className="min-w-0 p-5 sm:p-6">
                            <div className="flex min-w-0 flex-wrap items-start justify-between gap-2.5">
                              <div className="min-w-0 flex-[1_1_180px]">
                                <p className="text-caption font-medium leading-4 text-slate-500">
                                  {t("projectDetails.selectedStage")}

                                  {" · "}

                                  <bdi dir="ltr" className="tabular-nums">
                                    {selectedIndex + 1}/{stages?.length}
                                  </bdi>
                                </p>

                                <h2
                                  dir={isArabic ? "rtl" : "ltr"}
                                  className="mt-0.5 text-start text-section font-semibold leading-6 text-slate-900 [overflow-wrap:anywhere] sm:text-title"
                                >
                                  {selected.name}
                                </h2>
                              </div>

                              <StageBadge status={selected.status} tr={tr} />
                            </div>

                            {/* STAGE MAIN DATES */}

                            <dl className="mt-3 grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,135px),1fr))] gap-3 pt-4">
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
                                  className="flex min-w-0 items-start gap-2.5 rounded-2xl bg-white p-3.5"
                                >
                                  <Icon
                                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                                      late ? "text-rose-500" : "text-slate-400"
                                    }`}
                                  />

                                  <div className="min-w-0 flex-1">
                                    <dt className="text-caption leading-4 text-slate-500">
                                      {label}
                                    </dt>

                                    <dd
                                      className={`mt-0.5 text-label font-semibold leading-5 [overflow-wrap:anywhere] ${
                                        late
                                          ? "text-rose-700"
                                          : "text-slate-800"
                                      }`}
                                    >
                                      {value}
                                    </dd>

                                    {late && (
                                      <p className="text-caption font-medium text-rose-700">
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
                                <p className="mt-2 flex items-start gap-1.5 text-caption leading-5 text-amber-700">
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
                                  <p className="text-label font-semibold text-emerald-700">
                                    {t("projectDetails.stageCompleted")}
                                  </p>

                                  <p className="text-caption leading-4 text-slate-500">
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
                                className="flex items-center gap-2 border-b border-slate-100 py-3 text-label text-slate-500"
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
                                  className="flex items-start gap-1.5 text-label leading-5 text-slate-500"
                                >
                                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />

                                  {stageBlocker ||
                                    t("projectDetails.cannotReady")}
                                </p>

                                <button
                                  type="button"
                                  disabled
                                  className="inline-flex min-h-9 w-auto max-w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-label font-semibold text-white opacity-50"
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
                              <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 text-label font-medium text-slate-600 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 [&::-webkit-details-marker]:hidden">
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
                            <PortalCard className="rounded-[28px] border-0 bg-white/75 shadow-none">
                              <div className="flex flex-wrap items-center gap-2 p-4 text-label text-slate-600">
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
                      <PortalCard className="rounded-[28px] border-0 bg-white/75 shadow-none">
                        <div className="flex min-h-32 items-center justify-center gap-2 p-4 text-center text-label text-slate-500">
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
              <div className="space-y-4">
                <div className="grid gap-4 lg:grid-cols-2">
                  <section className="min-w-0 rounded-[28px] bg-white/75 p-5 sm:p-6">
                    <Heading icon={<User className="h-4 w-4" />}>
                      {t("projectDetails.info")}
                    </Heading>
                    <div className="mt-3">{projectInfo}</div>
                  </section>

                  <section className="min-w-0 rounded-[28px] bg-white/75 p-5 sm:p-6">
                    <Heading icon={<CalendarDays className="h-4 w-4" />}>
                      {t("projectDetails.keyDates")}
                    </Heading>
                    <div className="mt-3">{projectDates}</div>
                  </section>
                </div>

                {description}

                <button
                  type="button"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-label font-semibold text-white transition hover:bg-primary/90"
                  onClick={() => chooseSection("execution", activeStages?.[0])}
                >
                  {projectLocked || allStagesCompleted
                    ? t("projectDetails.viewExec")
                    : t("projectDetails.manageExec")}
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </button>
              </div>
            )}

            {/* ==========================================
                PROJECT SCHEDULE SECTION
            ========================================== */}

            {section === "schedule" && (
              <div className="space-y-4">
                <section className="rounded-[28px] bg-white/75 p-5 sm:p-6">
                  <Heading icon={<CalendarDays className="h-4 w-4" />}>
                    {t("projectDetails.schedule")}
                  </Heading>
                  <div className="mt-3">{projectDates}</div>
                </section>

                <section className="rounded-[28px] bg-white/75 p-5 sm:p-6">
                  <Heading icon={<Flag className="h-4 w-4" />}>
                    {t("projectDetails.stageSchedule")}
                  </Heading>

                  {stages === null ? (
                    <p className="mt-3 text-label text-amber-700">
                      {t("projectDetails.stageUnavailable")}
                    </p>
                  ) : !stages.length ? (
                    <p className="mt-3 text-label text-slate-500">
                      {t("projectDetails.noStages")}
                    </p>
                  ) : (
                    <div className="mt-4 space-y-2">
                      {[...stages]
                        .sort(
                          (a, b) =>
                            Number(isStageOverdue(b)) - Number(isStageOverdue(a)) ||
                            a.order - b.order,
                        )
                        .map((s) => {
                          const late = isStageOverdue(s);

                          return (
                            <button
                              key={s._id}
                              type="button"
                              onClick={() => select(s)}
                              className="flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-white p-4 text-start transition hover:shadow-[0_8px_24px_rgba(15,23,42,0.07)] focus-visible:ring-2 focus-visible:ring-blue-300"
                            >
                              <div className="min-w-0 flex-[1_1_180px]">
                                <p className="text-body font-semibold text-foreground [overflow-wrap:anywhere]">
                                  {s.name}
                                </p>
                                <p className="mt-1 text-label text-slate-500">
                                  {stageDate(s.startDate, locale)} –{" "}
                                  {stageDate(s.dueDate, locale)}
                                </p>
                              </div>

                              <StageBadge status={s.status} tr={tr} />

                              <span
                                className={`text-label font-semibold ${
                                  late ? "text-red-600" : "text-slate-500"
                                }`}
                              >
                                {late
                                  ? t("projectDetails.overdueWord")
                                  : !s.dueDate
                                    ? t("projectDetails.noDeadline")
                                    : duration(s.expectedDuration)}
                              </span>

                              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 rtl:rotate-180" />
                            </button>
                          );
                        })}
                    </div>
                  )}
                </section>
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
