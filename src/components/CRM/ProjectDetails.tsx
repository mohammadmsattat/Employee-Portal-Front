import { useCallback, useRef, useState } from "react";
import { useSlidingPill } from "@/hooks/useSlidingPill";
import { usePageHeader } from "@/hooks/usePageHeader";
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
  Building2,
  Check,
  Users,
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

import StageTasks from "@/components/projects/StageTasks";
import ProjectMonitoring from "./ProjectMonitoring";

import StageTransition, {
  getTransitionPlan,
  getApiErrorMessage,
} from "./StageTransition";

type StageContext = { workspace: any; folder: any; list: any };

import { useUpdateMyProjectStatusMutation } from "@/rtk/CRM/projectApi";
import ProjectLockNote from "@/components/Tasks/ProjectLockNote";


// ======================================================
// CONSTANTS
// ======================================================

const outline =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-label font-semibold text-slate-600 hover:bg-white/70 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50";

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
        className="inline-flex min-h-10 items-center justify-center rounded-full bg-white px-4 text-label font-semibold text-foreground transition hover:bg-white/70 disabled:cursor-not-allowed disabled:opacity-50 max-md:min-h-9 max-md:bg-secondary max-md:px-3.5"
      >
        {t("projectDetails.changeStatus")}
      </button>

      <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : close())}>
        <DialogContent className="max-w-sm rounded-[28px] p-6 max-md:!bottom-0 max-md:!left-0 max-md:!top-auto max-md:!w-full max-md:!max-w-none max-md:!translate-x-0 max-md:!translate-y-0 max-md:!rounded-b-none">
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
              className="min-h-10 rounded-full bg-white/70 px-4 text-label font-semibold text-foreground hover:bg-white disabled:opacity-50"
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
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 text-label font-semibold text-white hover:bg-portal-hover disabled:cursor-not-allowed disabled:opacity-50 shadow-pill"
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
// STAGE TRACK: all stages on one line, the picked one marked
// ======================================================

function StageTrack({
  stages,
  selectedId,
  disabled,
  locale,
  onSelect,
}: {
  stages: ProjectStage[];
  selectedId: string;
  disabled: boolean;
  locale: string;
  onSelect: (stage: ProjectStage) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <ol className="flex min-w-max">
        {stages.map((stage, index) => {
          const done = stage.status === "completed";
          const active = stage.status === "in_progress";
          const skipped = stage.status === "skipped";
          const late = isStageOverdue(stage);
          const picked = stage._id === selectedId;
          const last = index === stages.length - 1;

          const note = done
            ? stageDate(stage.completedAt, locale)
            : stage.dueDate
              ? stageDate(stage.dueDate, locale)
              : t("projectDetails.noDeadline");

          return (
            <li key={stage._id} className="relative flex min-w-[104px] flex-1 flex-col items-center">
              {!last && (
                <span
                  aria-hidden="true"
                  className={`absolute top-4 h-0.5 w-full rounded-full ltr:left-1/2 rtl:right-1/2 ${
                    done ? "bg-emerald-400" : "bg-slate-200"
                  }`}
                />
              )}

              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelect(stage)}
                aria-current={picked ? "step" : undefined}
                className="group relative z-10 flex w-full flex-col items-center gap-0.5 px-1 text-center focus-visible:outline-none"
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-label font-semibold transition ${
                    done
                      ? "bg-emerald-500 text-white"
                      : late
                        ? "bg-red-500 text-white"
                        : active
                          ? "bg-primary text-white"
                          : skipped
                            ? "bg-amber-100 text-amber-700"
                            : "bg-white text-slate-400"
                  } ${picked ? "ring-[3px] ring-blue-200" : "group-hover:ring-[3px] group-hover:ring-slate-200"}`}
                >
                  {done ? <Check className="h-4 w-4" /> : <bdi>{index + 1}</bdi>}
                </span>

                <span
                  className={`mt-1 line-clamp-1 text-label [overflow-wrap:anywhere] ${
                    picked ? "font-semibold text-foreground" : "font-medium text-slate-600"
                  }`}
                >
                  {stage.name}
                </span>

                <span className={`text-caption ${late ? "font-semibold text-red-600" : "text-slate-400"}`}>
                  {late ? t("projectDetails.overdueWord") : note}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ======================================================
// PROJECT SECTIONS
// ======================================================

type Section = "execution" | "team" | "details";

const sections: Section[] = ["execution", "team", "details"];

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

                        ${active ? "bg-white" : "bg-primary"}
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

    q.delete("date");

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
      id: "execution" as const,
      icon: Layers3,
      label: t("projectDetails.tabs.execution"),
    },
    {
      id: "team" as const,
      icon: Users,
      label: t("projectDetails.tabs.team"),
    },
    {
      id: "details" as const,
      icon: Info,
      label: t("projectDetails.tabs.details"),
    },
  ];

  usePageHeader(project?.title || t("projectDetails.back"), project?.number || undefined);
  const tabPill = useSlidingPill(section);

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
    <section className="surface p-5 sm:p-6 rounded-[22px] bg-white p-4 sm:p-5">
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
            <Link to="/projects" aria-label={t("projectDetails.back")} className={`${outline} max-md:h-11 max-md:w-11 max-md:min-h-0 max-md:p-0`}>
              <ArrowLeft className="rtl:rotate-180 h-4 w-4" />

              <span className="max-md:hidden">{t("projectDetails.back")}</span>
            </Link>

          </div>

          <button
            type="button"
            aria-label={t("projectDetails.refresh")}
            className={`${outline} max-md:h-11 max-md:w-11 max-md:min-h-0 max-md:p-0`}
            disabled={refreshing || savingStatus || loading}
            onClick={() => void refresh()}
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />

            <span className="max-md:hidden">{t("projectDetails.refresh")}</span>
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
          <PortalCard className="rounded-[28px] border-0 bg-white/60 shadow-none">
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
          <PortalCard className="rounded-[28px] border-0 bg-white/60 shadow-none">
            <div
              role="status"
              className="flex items-center justify-center gap-2 py-16 text-body text-slate-500"
            >
              <Loader2 className="h-5 w-5 animate-spin" />

              {t("projectDetails.loading")}
            </div>
          </PortalCard>
        ) : !project ? (
          <PortalCard className="rounded-[28px] border-0 bg-white/60 shadow-none">
            <div className="p-8 text-center text-body text-slate-600">
              {t("projectDetails.notFound")}
            </div>
          </PortalCard>
        ) : (
          <>
            {["cancelled", "closed"].includes(project.status || "") && (
              <ProjectLockNote
                className="mb-4"
                lock={{ status: project.status!, date: (project as any).cancelledAt, reason: (project as any).cancelReason }}
              />
            )}
            {!["cancelled", "closed"].includes(project.status || "") && (allStagesCompleted || project.status === "delivered") && (
              <div role="status" className="mb-4 flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-800">
                {project.status === "delivered" ? (
                  <PackageCheck className="mt-0.5 h-5 w-5 shrink-0" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-body font-semibold">
                    {project.status === "delivered"
                      ? t("projectDetails.done.delivered")
                      : skippedCount
                        ? t("projectDetails.done.required")
                        : t("projectDetails.done.all")}
                  </p>
                  <p className="mt-0.5 text-label text-emerald-700">
                    {project.status === "delivered"
                      ? project.actualDeliveryDate
                        ? t("projectDetails.done.deliveredOn", {
                            date: stageDate(project.actualDeliveryDate, locale),
                          })
                        : t("projectDetails.done.marked")
                      : canDeliverProject
                        ? t("projectDetails.done.review")
                        : t("projectDetails.done.none")}
                  </p>
                </div>
              </div>
            )}

            {projectLocked && (
              <p className="mb-4 flex items-center gap-2 text-label text-slate-500">
                <Lock className="h-4 w-4" />
                {t("projectDetails.readOnlyProject")}
              </p>
            )}

            <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:items-start">
              {/* ---------- SIDEBAR: everything about the project, once ---------- */}
              <aside className="min-w-0 space-y-4">
                <section className="surface p-5 rounded-[22px] bg-white p-4 sm:p-5">
                  <p dir="ltr" className="text-start text-caption font-semibold text-slate-500 max-md:hidden">
                    {project.number || "—"}
                  </p>
                  <h1
                    dir={isArabic ? "rtl" : "ltr"}
                    className="mt-1 text-start text-section font-semibold leading-snug text-foreground [overflow-wrap:anywhere] max-md:hidden"
                  >
                    {project.title || "—"}
                  </h1>

                  <div className="mt-3 flex flex-wrap items-center gap-2 max-md:mt-0">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-semibold ring-1 ${statusColor(
                        project.status,
                      )}`}
                    >
                      {projectStatusLabel(project.status, tr)}
                    </span>
                    {projectStatusEditor}
                  </div>

                  <div className="mt-5">
                    <div className="flex items-end justify-between gap-3">
                      <p className="text-caption text-slate-500">{t("projectDetails.m.progress")}</p>
                      <p dir="ltr" className="text-title font-semibold tabular-nums text-foreground">
                        {progress === null ? "—" : `${progress}%`}
                      </p>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={progress ?? 0}
                      className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200"
                    >
                      <div className="h-full rounded-full bg-brand animate-bar max-md:bg-[hsl(223_52%_42%)] ltr:origin-left rtl:origin-right" style={{ width: `${progress ?? 0}%` }} />
                    </div>
                    {(() => {
                      const deadline = deadlineOf(project as any, today, t);
                      const late = deadline.tone.includes("red");
                      return (
                        <p className={`mt-2 flex items-center gap-2 text-label font-medium ${late ? "text-red-600" : "text-slate-600"}`}>
                          <CalendarDays className="h-4 w-4 shrink-0" />
                          {deadline.text}
                        </p>
                      );
                    })()}
                  </div>

                  <dl className="mt-5 space-y-3 border-t border-slate-200/70 pt-4">
                    {[
                      [t("projectDetails.client"), <bdi key="c">{projectClient(project)}</bdi>],
                      [
                        t("projectDetails.manager"),
                        relationName(project.managerId) ? (
                          <span key="m" className="inline-flex min-w-0 items-center gap-2">
                            <PersonAvatar
                              name={relationName(project.managerId)}
                              image={(project.managerId as any)?.profileImage}
                              className="h-6 w-6"
                            />
                            <bdi className="truncate">{relationName(project.managerId)}</bdi>
                          </span>
                        ) : null,
                      ],
                      [t("projectDetails.f.start"), project.startDate ? stageDate(project.startDate, locale) : null],
                      [t("projectDetails.f.deadline"), project.dueDate ? stageDate(project.dueDate, locale) : null],
                    ]
                      .filter(([, value]) => Boolean(value))
                      .map(([label, value]) => (
                        <div key={String(label)} className="flex min-w-0 items-center justify-between gap-3 text-label">
                          <dt className="shrink-0 text-slate-500">{label}</dt>
                          <dd className="min-w-0 text-end font-semibold text-foreground [overflow-wrap:anywhere]">{value}</dd>
                        </div>
                      ))}
                  </dl>

                  {(canDeliverProject || folderLink) && (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {canDeliverProject && (
                        <button
                          type="button"
                          disabled={deliveryBusy}
                          onClick={() => void markAsDelivered()}
                          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 text-label font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isUpdatingProjectStatus ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <PackageCheck className="h-4 w-4" />
                          )}
                          {t("projectDetails.markDelivered")}
                        </button>
                      )}
                      {folderLink && (
                        <Link
                          to={folderLink}
                          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-label font-semibold text-foreground transition hover:bg-white/70"
                        >
                          <FolderKanban className="h-4 w-4" />
                          {t("projectDetails.folder")}
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" />
                        </Link>
                      )}
                    </div>
                  )}
                </section>

              </aside>

              {/* ---------- MAIN: stages, then the work ---------- */}
              <div className="min-w-0 space-y-4">
                {stages && stages.length > 0 && selected && (
                  <section className="surface px-3 py-3 rounded-[22px] bg-white pt-4">
                    <StageTrack
                      stages={stages}
                      selectedId={selected._id}
                      disabled={savingStatus}
                      locale={locale}
                      onSelect={(stage) => {
                        if (!savingStatus) select(stage);
                      }}
                    />
                  </section>
                )}
                {stages === null && (
                  <p className="text-label text-amber-700">{t("projectDetails.stageUnavailable")}</p>
                )}
                {stages && stages.length === 0 && (
                  <p className="text-label text-slate-500">{t("projectDetails.noStages")}</p>
                )}

                <nav
                  aria-label={t("projectDetails.ariaSections")}
                  ref={tabPill.box as any}
                  className="relative flex gap-1 overflow-x-auto rounded-full bg-white/60 p-1.5"
                >
                  {tabPill.indicator}
                  {nav.map((item) => {
                    const isActive = section === item.id;
                    const Icon = item.icon;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        ref={tabPill.setItem(item.id)}
                        aria-current={isActive ? "page" : undefined}
                        disabled={savingStatus}
                        onClick={() => chooseSection(item.id)}
                        className={`relative flex min-h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 text-label font-semibold transition disabled:opacity-50 ${
                          isActive ? "text-primary-foreground" : "text-slate-600 hover:bg-white"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.label}
                      </button>
                    );
                  })}
                </nav>

                {section === "execution" &&
                  (selected ? (
                    <>
                      <section className="min-w-0 surface p-4 sm:p-5 rounded-[22px] bg-white p-4 sm:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <h2
                              dir={isArabic ? "rtl" : "ltr"}
                              className="text-start text-section font-semibold text-foreground [overflow-wrap:anywhere]"
                            >
                              {selected.name}
                              <bdi dir="ltr" className="ms-2 text-label font-medium tabular-nums text-slate-400">
                                {selectedIndex + 1}/{stages?.length}
                              </bdi>
                            </h2>
                            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-label text-slate-500">
                              <span>
                                {stageDate(selected.startDate, locale)} – {stageDate(selected.dueDate, locale)}
                              </span>
                              {isStageOverdue(selected) && (
                                <span className="font-semibold text-red-600">{t("projectDetails.overdueWord")}</span>
                              )}
                              {selected.expectedDuration != null && <span>· {duration(selected.expectedDuration)}</span>}
                            </p>
                          </div>
                          <StageBadge status={selected.status} tr={tr} />
                        </div>

                        {!selected.dueDate && ["not_started", "in_progress"].includes(selected.status) && (
                          <p className="mt-3 flex items-center gap-2 text-label text-amber-700">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            {t("projectDetails.noStageDeadline")}
                          </p>
                        )}

                        <div className="mt-4">
                          {selected.status === "completed" ? (
                            <div role="status" className="flex items-start gap-3 rounded-2xl bg-emerald-50 p-3.5 text-emerald-800">
                              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                              <div>
                                <p className="text-body font-semibold">{t("projectDetails.stageCompleted")}</p>
                                <p className="text-label text-emerald-700">
                                  {selected.completedAt
                                    ? t("projectDetails.completedOn", { date: stageDate(selected.completedAt, locale) })
                                    : t("projectDetails.stageComplete")}
                                </p>
                              </div>
                            </div>
                          ) : selected.status === "skipped" ? (
                            <p role="status" className="flex items-center gap-2 text-label text-slate-500">
                              <Lock className="h-4 w-4 shrink-0" />
                              {t("projectDetails.stageSkipped")}
                            </p>
                          ) : canEditStage && plan && sourceContext ? (
                            <StageTransition
                              key={`${project._id}-${selected._id}-${plan.mode}`}
                              projectId={project._id}
                              selectedId={selected._id}
                              plan={plan}
                              listId={getId(sourceContext.list)}
                              disabled={refreshing || savingStatus || tasksBusy || treeQuery.isFetching}
                              refreshVersion={refreshVersion + tasksVersion}
                              loadProject={loadProjectForTransition}
                              run={saveStatus}
                              onSelect={select}
                            />
                          ) : (
                            <div className="space-y-2">
                              <p role="status" className="flex items-start gap-2 text-label text-slate-500">
                                <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                                {stageBlocker || t("projectDetails.cannotReady")}
                              </p>
                            </div>
                          )}
                        </div>

                        <details key={`details-${selected._id}`} className="group mt-3 min-w-0">
                          <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 text-label font-medium text-slate-600 hover:text-primary [&::-webkit-details-marker]:hidden">
                            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-90 rtl:group-open:rotate-90" />
                            {t("projectDetails.moreDetails")}
                          </summary>

                          <dl className="pb-2">
                            <Field label={t("projectDetails.maxDuration")} value={duration(selected.maxDurationDays)} />
                            <Field label={t("projectDetails.completedAt")} value={stageDate(selected.completedAt, locale)} />
                            <Field
                              label={t("projectDetails.descriptionLabel")}
                              value={<span dir="auto" className="whitespace-pre-line">{selected.description || "—"}</span>}
                            />
                          </dl>
                        </details>
                      </section>

                      {context ? (
                        <StageTasks
                          key={`${project._id}-${selected._id}-${getId(context.list)}`}
                          context={context}
                          locked={projectLocked || !["not_started", "in_progress"].includes(selected.status) || savingStatus}
                          planning={selected.status === "not_started"}
                          onTasksChanged={onTasksChanged}
                          refreshVersion={refreshVersion}
                        />
                      ) : (
                        <section className="surface p-5 sm:p-6 rounded-[22px] bg-white p-4 sm:p-5">
                          <div className="flex flex-wrap items-center gap-2 text-label text-slate-600">
                            {treeQuery.isLoading || treeQuery.isFetching ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                {t("projectDetails.loading")}
                              </>
                            ) : (
                              <>
                                <AlertCircle className="h-4 w-4" />
                                {treeQuery.isError
                                  ? t("projectDetails.taskAccess")
                                  : !getId(selected.externalListId)
                                    ? t("projectDetails.noList")
                                    : t("projectDetails.listUnavailable")}
                                {treeQuery.isError && (
                                  <button type="button" className={outline} onClick={() => void treeQuery.refetch()}>
                                    {t("projectDetails.retry")}
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </section>
                      )}
                    </>
                  ) : (
                    <section className="surface p-6 text-label text-slate-500 rounded-[22px] bg-white p-4 sm:p-5">
                      {t("projectDetails.noStageManage")}
                    </section>
                  ))}

                {/* ---------- TEAM ---------- */}
                {section === "team" && (
                  <ProjectMonitoring
                    key={`team-${project._id}-${refreshVersion}-${tasksVersion}`}
                    projectId={project._id}
                    mode="team"
                  />
                )}

                {/* ---------- DETAILS ---------- */}
                {section === "details" && (
                  <>
                    <section className="surface p-5 rounded-[22px] bg-white p-4 sm:p-5">
                      <h2 className="text-section font-semibold text-foreground">{t("projectDetails.projectInfo")}</h2>

                      <dl className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                        {[
                          [t("projectDetails.f.contract"), typeof project.contractId === "object" ? project.contractId?.number || project.contractId?.title : ""],
                          [t("projectDetails.f.pipeline"), relationName(project.pipelineId)],
                          [t("projectDetails.f.owner"), relationName(project.ownerId)],
                          [t("projectDetails.f.delivery"), project.actualDeliveryDate ? stageDate(project.actualDeliveryDate, locale) : ""],
                          [t("projectDetails.f.closed"), project.closedAt ? stageDate(project.closedAt, locale) : ""],
                        ]
                          .filter(([, value]) => Boolean(value))
                          .map(([label, value]) => (
                            <div key={String(label)} className="flex min-w-0 items-center justify-between gap-3 border-b border-slate-200/60 pb-2 text-label">
                              <dt className="shrink-0 text-slate-500">{label}</dt>
                              <dd className="min-w-0 text-end font-semibold text-foreground [overflow-wrap:anywhere]">
                                <bdi>{value}</bdi>
                              </dd>
                            </div>
                          ))}
                      </dl>

                      {project.description && (
                        <p dir="auto" className="mt-4 whitespace-pre-line text-body text-slate-700 [overflow-wrap:anywhere]">
                          {project.description}
                        </p>
                      )}
                    </section>

                    <ProjectMonitoring
                      key={`stats-${project._id}-${refreshVersion}-${tasksVersion}`}
                      projectId={project._id}
                      mode="stats"
                    />
                  </>
                )}
              </div>
            </div>
          </>
        )}

</main>
    </>
  );
}
