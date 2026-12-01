import { useRef, useState } from "react";
import type { ReactNode } from "react";

import { Link, useParams, useSearchParams } from "react-router-dom";

import { useTranslation } from "react-i18next";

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
} from "lucide-react";

import Layout from "@/components/layout/Layout";
import PortalCard from "@/components/portal/PortalCard";

import { useProjects } from "@/hooks/CRM/useProjects";
import { useGetWorkspaceTreeQuery } from "@/rtk/Tasks/workspaceApi";

import { useToast } from "@/hooks/use-toast";
import { resolveEffectiveListRole } from "@/lib/permissions";

import {
  getId,
  relationName,
  projectClient,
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

import type { StageContext } from "./ProjectStageTasks";

import {
  portalProjectMutationsEnabled,
  updatePortalProjectStatus,
  updatePortalStageStatus,
} from "./portalProjectMutations";

/* ========================================================================== */
/*                                 CONSTANTS                                  */
/* ========================================================================== */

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

/* ========================================================================== */
/*                                  HELPERS                                   */
/* ========================================================================== */

const isLocked = (project: PortalProject) =>
  !operational.includes(project.status || "");

const arr = (value: any): any[] => (Array.isArray(value) ? value : []);

/* ========================================================================== */
/*                             GET STAGE CONTEXT                              */
/* ========================================================================== */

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

/* ========================================================================== */
/*                               DISPLAY FIELD                                */
/* ========================================================================== */

function Field({ label, value }: { label: string; value: ReactNode }) {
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

/* ========================================================================== */
/*                              STATUS EDITOR                                 */
/* ========================================================================== */

function StatusEditor({
  value,
  options,
  label,
  disabled,
  onSave,
  tr,
}: {
  value: string;

  options: {
    value: string;
    label: string;
  }[];

  label: string;

  disabled: boolean;

  onSave: (next: string) => Promise<void>;

  tr: Translate;
}) {
  const [next, setNext] = useState(value);

  const [saving, setSaving] = useState(false);

  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="min-w-[140px] flex-1 text-xs text-slate-500">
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
        className={outline}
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

        {tr("common.save", "Save", "حفظ")}
      </button>
    </div>
  );
}

/* ========================================================================== */
/*                              PROJECT DETAILS                               */
/* ========================================================================== */

type Section = "overview" | "execution" | "schedule";
const sections: Section[] = ["overview", "execution", "schedule"];
const clientLabels: Record<string, [string, string]> = {
  new: ["New", "جديد"],
  in_progress: ["In progress", "قيد التنفيذ"],
  waiting_you: ["Waiting for you", "بانتظارك"],
  delivered: ["Delivered", "تم التسليم"],
  closed: ["Closed", "مغلق"],
};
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

function Heading({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <h3 className="flex min-w-0 items-center gap-2 border-b border-slate-200 pb-2 text-sm font-semibold text-slate-800">
      <span className="shrink-0 text-blue-600">{icon}</span>
      {children}
    </h3>
  );
}

/* ========================================================================== */
/*                           VERTICAL STAGE SIDEBAR                           */
/* ========================================================================== */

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
  const completedCount = stages.filter(
    (stage) => stage.status === "completed",
  ).length;

  const completionPercentage = stages.length
    ? (completedCount / stages.length) * 100
    : 0;

  return (
    <div className="mx-auto w-full max-w-[240px] min-w-0">
      {/* ================================================================ */}
      {/* STAGES COMPLETION INDICATOR                                      */}
      {/* ================================================================ */}

      <div className="mb-3 px-1">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-[10px] font-medium text-slate-500">
            {tr(
              "projects.stages.completed",
              "Completed stages",
              "المراحل المكتملة",
            )}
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
          aria-label={tr(
            "projects.stages.completed",
            "Completed stages",
            "المراحل المكتملة",
          )}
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

      {/* ================================================================ */}
      {/* CONNECTED VERTICAL STAGES                                        */}
      {/* ================================================================ */}

      <div className="flex min-w-0 flex-col">
        {stages.map((stage, index) => {
          /* ------------------------------------------------------------ */
          /* STAGE STATE                                                  */
          /* ------------------------------------------------------------ */

          const selected = stage._id === selectedId;

          const done = stage.status === "completed";

          const active = stage.status === "in_progress";

          const skipped = stage.status === "skipped";

          const late = isStageOverdue(stage);

          const first = index === 0;

          const Icon = stageStyles[stage.status]?.icon || Layers3;

          /* ------------------------------------------------------------ */
          /* ARROW GEOMETRY                                               */
          /* ------------------------------------------------------------ */

          /*
           * All stages use the same dimensions.
           *
           * Width: 200
           * Height: 116
           * Arrow depth: 26
           *
           * The upper notch matches the bottom arrow
           * of the previous stage.
           */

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

          /* ------------------------------------------------------------ */
          /* STAGE BACKGROUND                                             */
          /* ------------------------------------------------------------ */

          const fill = active
            ? "fill-blue-600"
            : done
              ? "fill-emerald-50"
              : skipped
                ? "fill-amber-50"
                : "fill-slate-50";

          /* ------------------------------------------------------------ */
          /* STAGE BORDER                                                 */
          /* ------------------------------------------------------------ */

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

          /* ------------------------------------------------------------ */
          /* STAGE TITLE COLOR                                            */
          /* ------------------------------------------------------------ */

          const titleColor = active
            ? "text-white"
            : done
              ? "text-emerald-800"
              : skipped
                ? "text-amber-800"
                : selected
                  ? "text-blue-800"
                  : "text-slate-700";

          /* ------------------------------------------------------------ */
          /* STAGE STATUS COLOR                                           */
          /* ------------------------------------------------------------ */

          const statusColor = active
            ? "text-blue-100"
            : done
              ? "text-emerald-600"
              : skipped
                ? "text-amber-700"
                : "text-slate-500";

          /* ------------------------------------------------------------ */
          /* ICON BACKGROUND                                              */
          /* ------------------------------------------------------------ */

          const iconStyle = active
            ? "bg-white/15 text-white"
            : done
              ? "bg-emerald-100 text-emerald-600"
              : skipped
                ? "bg-amber-100 text-amber-700"
                : selected
                  ? "bg-blue-100 text-blue-600"
                  : "bg-slate-200/80 text-slate-500";

          /* ------------------------------------------------------------ */
          /* ACCESSIBLE STAGE LABEL                                       */
          /* ------------------------------------------------------------ */

          const accessibleLabel = [
            `${index + 1}. ${stage.name}`,
            stageLabel(stage.status, tr),

            selected
              ? tr(
                  "projects.selectedStage",
                  "Selected stage",
                  "المرحلة المحددة",
                )
              : "",

            late ? tr("projects.stats.overdue", "Overdue", "متأخرة") : "",
          ]
            .filter(Boolean)
            .join(" — ");

          /* ============================================================ */
          /* STAGE BUTTON                                                 */
          /* ============================================================ */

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
              {/* ====================================================== */}
              {/* ARROW BACKGROUND & BORDER                              */}
              {/* ====================================================== */}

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

              {/* ====================================================== */}
              {/* STAGE CONTENT                                          */}
              {/* ====================================================== */}

              <span
                className={`
                  absolute inset-x-3
                  flex min-w-0 items-center gap-2

                  ${first ? "top-3 bottom-[28px]" : "top-[28px] bottom-[28px]"}
                `}
              >
                {/* -------------------------------------------------- */}
                {/* STAGE ICON                                         */}
                {/* -------------------------------------------------- */}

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

                {/* -------------------------------------------------- */}
                {/* STAGE NAME & STATUS                                */}
                {/* -------------------------------------------------- */}

                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  {/* Stage Name */}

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

                  {/* Stage Status */}

                  <span
                    className={`
                      truncate text-[10px]
                      font-medium leading-[14px]

                      ${statusColor}
                    `}
                  >
                    {stageLabel(stage.status, tr)}
                  </span>

                  {/* Overdue Indicator */}

                  {late && (
                    <span
                      className={`
                        flex min-w-0 items-center gap-1
                        text-[10px] font-semibold leading-3

                        ${active ? "text-rose-100" : "text-rose-600"}
                      `}
                    >
                      <Clock className="h-3 w-3 shrink-0" />

                      <span className="truncate">
                        {tr("projects.stats.overdue", "Overdue", "متأخرة")}
                      </span>
                    </span>
                  )}
                </span>

                {/* -------------------------------------------------- */}
                {/* SELECTED STAGE INDICATOR                           */}
                {/* -------------------------------------------------- */}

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

              {/* ====================================================== */}
              {/* STAGE NUMBER                                           */}
              {/* ====================================================== */}

              <span
                dir="ltr"
                aria-hidden="true"
                className={`
                  absolute bottom-[11px] start-1/2
                  -translate-x-1/2
                  text-[10px] font-semibold
                  leading-none tabular-nums
                  rtl:translate-x-1/2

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

export default function ProjectDetails() {
  const { projectId } = useParams<{ projectId: string }>();
  const [params, setParams] = useSearchParams();
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";
  const rtl = i18n.dir(locale) === "rtl";
  const tr: Translate = (key, en, ar) =>
    t(key, { defaultValue: /^ar(?:-|$)/i.test(locale) ? ar : en });
  const { projects, loading, error, refetch } = useProjects();
  const { toast } = useToast();
  const project = (
    Array.isArray(projects) ? (projects as PortalProject[]) : []
  ).find((p) => p._id === projectId);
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
  const stages = project ? projectStages(project) : null;
  const selected =
    stages?.find((s) => s._id === params.get("stageId")) ||
    stages?.find((s) => s.status === "in_progress") ||
    stages?.find((s) => s.status === "not_started") ||
    stages?.[0];
  const requestedSection = params.get("section") as Section;
  const section: Section = sections.includes(requestedSection)
    ? requestedSection
    : "execution";
  const context =
    project && !treeQuery.isError && !error
      ? getStageContext(tree, project, selected)
      : null;
  const selectedIndex = stages?.findIndex((s) => s._id === selected?._id) ?? -1;
  const projectLocked = !project || isLocked(project);
  const managerAccess = Boolean(
    context &&
    ["owner", "manager"].includes(
      resolveEffectiveListRole({
        workspaceRole:
          context.workspace.role || context.workspace.workspaceRole,
        folderRole: context.folder.role || context.folder.folderRole,
        listRole: context.list.role || context.list.listRole,
      }),
    ),
  );
  const canEditProject = Boolean(
    project && !error && !projectLocked && portalProjectMutationsEnabled,
  );
  const canEditStage = canEditProject && managerAccess;
  const [refreshing, setRefreshing] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const requestBusy = useRef(false);
  const [stagePickerOpen, setStagePickerOpen] = useState(false);
  const chooseSection = (next: Section, stage?: ProjectStage) => {
    const q = new URLSearchParams(params);
    q.set("section", next);
    if (next !== "schedule") q.delete("date");
    if (stage) q.set("stageId", stage._id);
    setParams(q, { replace: section === next });
  };
  const select = (stage: ProjectStage) => chooseSection("execution", stage);
  const refreshProject = async () => {
    const result: any = await Promise.resolve(refetch());
    if (result?.error) throw result.error;
  };
  const refresh = async () => {
    if (requestBusy.current) return;
    requestBusy.current = true;
    setRefreshing(true);
    try {
      await refreshProject();
      if (project && !error) {
        const result = await treeQuery.refetch();
        if (result.error) throw result.error;
      }
    } catch (e: any) {
      toast({
        title: tr("projects.refreshFailed", "Refresh failed", "تعذر التحديث"),
        description: e?.data?.message || e?.message,
        variant: "destructive",
      });
    } finally {
      setRefreshVersion((v) => v + 1);
      setRefreshing(false);
      requestBusy.current = false;
    }
  };
  const saveStatus = async (fn: () => Promise<unknown>) => {
    if (requestBusy.current) return;
    requestBusy.current = true;
    setSavingStatus(true);
    try {
      await fn();
      try {
        await refreshProject();
        toast({ title: tr("common.updated", "Updated", "تم التحديث") });
      } catch {
        toast({
          title: tr(
            "projects.savedRefreshFailed",
            "Saved, but refresh failed",
            "تم الحفظ ولكن تعذر تحديث البيانات",
          ),
          description: tr(
            "projects.refreshBeforeEditing",
            "Refresh before making another change.",
            "حدّث الصفحة قبل إجراء تعديل آخر.",
          ),
          variant: "destructive",
        });
      }
    } catch (e: any) {
      toast({
        title: tr("common.error", "Update failed", "تعذر التحديث"),
        description: e?.data?.message || e?.message,
        variant: "destructive",
      });
      // The API may reject a stale previousStatus; reload the latest data.
      try {
        await refreshProject();
      } catch {
        /* error is handled by the query */
      }
    } finally {
      setSavingStatus(false);
      requestBusy.current = false;
    }
  };
  const value = project?.progress;
  const progress =
    value != null &&
    String(value).trim() !== "" &&
    Number.isFinite(Number(value))
      ? Math.max(0, Math.min(100, Number(value)))
      : null;
  const completed = stages?.filter((s) => s.status === "completed").length;
  const lateStages = stages?.filter(isStageOverdue);
  const activeStages = stages?.filter((s) => s.status === "in_progress");
  const missingDue = stages?.filter(
    (s) => ["not_started", "in_progress"].includes(s.status) && !s.dueDate,
  );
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
      ? `/tasks?${new URLSearchParams({ type: "folder", workspaceId: getId(project.externalWorkspaceId), folderId: getId(project.externalFolderId) })}`
      : null;
  const lateProject = project && !projectLocked && overdueDate(project.dueDate);
  const nav = [
    {
      id: "overview" as const,
      icon: LayoutDashboard,
      label: tr("projects.overview", "Overview", "نظرة عامة"),
    },
    {
      id: "execution" as const,
      icon: Layers3,
      label: tr("projects.execution", "Execution", "التنفيذ"),
    },
    {
      id: "schedule" as const,
      icon: CalendarDays,
      label: tr("projects.schedule", "Schedule", "المواعيد"),
    },
  ];
  const duration = (days?: number) =>
    days == null ? "—" : `${days} ${tr("common.days", "days", "أيام")}`;
  const projectStatusEditor =
    project && canEditProject ? (
      <StatusEditor
        key={`${project._id}-${project.status}`}
        value={project.status!}
        options={operational.map((status) => ({
          value: status,
          label: projectStatusLabel(status, tr),
        }))}
        label={tr(
          "projects.updateStatus",
          "Operational project status",
          "حالة المشروع التشغيلية",
        )}
        disabled={refreshing || savingStatus}
        onSave={(next) =>
          saveStatus(() =>
            updatePortalProjectStatus(project._id, next, project.status!),
          )
        }
        tr={tr}
      />
    ) : null;
  const projectDates = project ? (
    <dl>
      <Field
        label={tr("projects.fields.startDate", "Start date", "تاريخ البدء")}
        value={stageDate(project.startDate, locale)}
      />
      <Field
        label={tr("projects.fields.deadline", "Deadline", "موعد التسليم")}
        value={
          <span className={lateProject ? "text-rose-600" : ""}>
            {stageDate(project.dueDate, locale)}
          </span>
        }
      />
      <Field
        label={tr(
          "projects.actualDeliveryDate",
          "Actual delivery",
          "التسليم الفعلي",
        )}
        value={stageDate(project.actualDeliveryDate, locale)}
      />
      <Field
        label={tr("projects.closedAt", "Closed at", "تاريخ الإغلاق")}
        value={stageDate(project.closedAt, locale)}
      />
    </dl>
  ) : null;
  const projectInfo = project ? (
    <dl>
      <Field
        label={tr("projects.manager", "Project manager", "مدير المشروع")}
        value={relationName(project.managerId) || "—"}
      />
      <Field
        label={tr("projects.client", "Client", "العميل")}
        value={projectClient(project) || "—"}
      />
      <Field
        label={tr("projects.contract", "Contract", "العقد")}
        value={
          typeof project.contractId === "object"
            ? project.contractId?.number || project.contractId?.title || "—"
            : "—"
        }
      />
      <Field
        label={tr("projects.pipeline", "Pipeline", "مسار التنفيذ")}
        value={relationName(project.pipelineId) || "—"}
      />
      <Field
        label={tr("projects.owner", "Project owner", "مالك المشروع")}
        value={relationName(project.ownerId) || "—"}
      />
      <Field
        label={tr("projects.clientStatus", "Client status", "حالة العميل")}
        value={
          project.clientStatus
            ? tr(
                `projects.clientStatus.${project.clientStatus}`,
                ...(clientLabels[project.clientStatus] ||
                  ([project.clientStatus, project.clientStatus] as [
                    string,
                    string,
                  ])),
              )
            : "—"
        }
      />
    </dl>
  ) : null;
  const description = project?.description ? (
    <section className="min-w-0">
      <Heading icon={<Info className="h-4 w-4" />}>
        {tr("projects.description", "Description", "الوصف")}
      </Heading>
      <p
        dir="auto"
        className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-600 [overflow-wrap:anywhere]"
      >
        {project.description}
      </p>
    </section>
  ) : null;
  return (
    <Layout>
      <main
        dir={rtl ? "rtl" : "ltr"}
        className="mx-auto w-full max-w-[1500px] min-w-0 space-y-3 px-3 py-4 sm:px-5 sm:py-5"
      >
        {/* Navigation */}
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Link to="/projects" className={outline}>
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
              {tr("projects.backToList", "Projects", "المشاريع")}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300 rtl:rotate-180" />
            <span className="min-w-0 truncate text-xs font-medium text-slate-500">
              {project?.number ||
                tr("projects.details", "Project details", "تفاصيل المشروع")}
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
            {tr("common.refresh", "Refresh", "تحديث")}
          </button>
        </div>
        {error ? (
          <PortalCard>
            <div
              role="alert"
              className="flex min-h-40 flex-col items-center justify-center gap-3 p-4 text-center text-sm text-rose-700"
            >
              <AlertCircle className="h-6 w-6" />
              {tr(
                "projects.loadFailed",
                "Unable to load projects. Try refreshing.",
                "تعذر تحميل المشاريع. أعد التحديث.",
              )}
              <button
                type="button"
                disabled={refreshing}
                className={outline}
                onClick={() => void refresh()}
              >
                {tr("common.retry", "Retry", "إعادة المحاولة")}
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
              {tr("common.loading", "Loading...", "جار التحميل...")}
            </div>
          </PortalCard>
        ) : !project ? (
          <PortalCard>
            <div className="p-8 text-center text-sm text-slate-600">
              {tr(
                "projects.notFound",
                "Project not found or you do not have access.",
                "المشروع غير موجود أو لا تملك صلاحية الوصول إليه.",
              )}
            </div>
          </PortalCard>
        ) : (
          <>
            {/* ========================================================================== */}
            {/*                            PROJECT COMMAND HEADER                          */}
            {/* ========================================================================== */}

            <PortalCard>
              <div className="min-w-0">
                {/* ================================================================== */}
                {/* PROJECT IDENTITY & ACTIONS                                         */}
                {/* ================================================================== */}

                <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-5">
                  {/* Project Identity */}

                  <div className="flex min-w-0 flex-[1_1_280px] items-start gap-3">
                    {/* Project Icon */}

                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50/80 text-blue-600">
                      <FolderKanban className="h-6 w-6" strokeWidth={1.7} />
                    </div>

                    {/* Project Main Information */}

                    <div className="min-w-0 flex-1">
                      {/* Project Number & Status */}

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
                      </div>

                      {/* Project Title */}

                      <h1
                        dir="auto"
                        className="min-w-0 text-start text-lg font-semibold leading-7 tracking-tight text-slate-900 [overflow-wrap:anywhere] sm:text-xl"
                      >
                        {project.title || "—"}
                      </h1>

                      {/* Client & Manager */}

                      <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5">
                        {/* Client */}

                        <div className="flex min-w-0 max-w-full items-center gap-1.5 text-[11px] leading-5">
                          <span className="shrink-0 text-slate-400">
                            {tr("projects.client", "Client", "العميل")}:
                          </span>

                          <span
                            dir="auto"
                            className="min-w-0 font-medium text-slate-700 [overflow-wrap:anywhere]"
                          >
                            {projectClient(project) || "—"}
                          </span>
                        </div>

                        {/* Project Manager */}

                        <div className="flex min-w-0 max-w-full items-center gap-1.5 text-[11px] leading-5">
                          <User
                            className="h-3.5 w-3.5 shrink-0 text-slate-400"
                            strokeWidth={1.8}
                          />

                          <span className="shrink-0 text-slate-400">
                            {tr("projects.managerShort", "Manager", "المدير")}:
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

                  {/* ================================================================ */}
                  {/* PROJECT ACTIONS                                                  */}
                  {/* ================================================================ */}

                  {((canEditProject && section !== "overview") ||
                    folderLink) && (
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      {/* Change Project Status */}

                      {canEditProject && section !== "overview" && (
                        <button
                          type="button"
                          disabled={refreshing || savingStatus}
                          onClick={() => chooseSection("overview")}
                          className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {tr(
                            "projects.updateStatusShort",
                            "Change status",
                            "تغيير الحالة",
                          )}
                        </button>
                      )}

                      {/* Open Project Folder */}

                      {folderLink && (
                        <Link
                          to={folderLink}
                          className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2 text-xs font-semibold text-blue-700 transition-colors hover:border-blue-200 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
                        >
                          <FolderKanban className="h-3.5 w-3.5 shrink-0" />

                          {tr(
                            "projects.openFolder",
                            "Project folder",
                            "مجلد المشروع",
                          )}

                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" />
                        </Link>
                      )}
                    </div>
                  )}
                </div>

                {/* ================================================================== */}
                {/* PROJECT PERFORMANCE STRIP                                          */}
                {/* ================================================================== */}

                <div className="border-y border-slate-100 bg-slate-50/30 px-3 py-2 sm:px-4">
                  <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,145px),1fr))] gap-1">
                    {[
                      {
                        id: "progress",
                        label: tr(
                          "projects.reportedProgress",
                          "Reported progress",
                          "الإنجاز المسجل",
                        ),
                        value: progress === null ? "—" : `${progress}%`,
                        Icon: LayoutDashboard,
                        color: "text-blue-700",
                        iconColor: "text-blue-500",
                        target: "overview" as const,
                      },
                      {
                        id: "completed",
                        label: tr(
                          "projects.stages.completed",
                          "Completed stages",
                          "المراحل المكتملة",
                        ),
                        value: stages ? `${completed}/${stages.length}` : "—",
                        Icon: Layers3,
                        color: "text-emerald-700",
                        iconColor: "text-emerald-500",
                        target: "execution" as const,
                      },
                      {
                        id: "active",
                        label: tr(
                          "projects.activeStages",
                          "Active stages",
                          "المراحل النشطة",
                        ),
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
                        label: tr(
                          "projects.overdueStages",
                          "Overdue stages",
                          "المراحل المتأخرة",
                        ),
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
                        label: tr(
                          "projects.fields.deadline",
                          "Deadline",
                          "موعد التسليم",
                        ),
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
                          {/* Metric Label */}

                          <span className="flex min-w-0 w-full items-center gap-1.5">
                            <Icon
                              className={`h-3.5 w-3.5 shrink-0 ${item.iconColor}`}
                              strokeWidth={1.8}
                            />

                            <span className="min-w-0 flex-1 text-[11px] font-medium leading-4 text-slate-500 [overflow-wrap:anywhere]">
                              {item.label}
                            </span>
                          </span>

                          {/* Metric Value */}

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

                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition-colors group-hover:text-blue-500 rtl:rotate-180" />
                          </span>

                          {/* Consistent Bottom Area */}

                          <span className="mt-2 block h-1 w-full">
                            {/* Project Reported Progress */}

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

                            {/* Completed Stages Progress */}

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

                {/* ================================================================== */}
                {/* PROJECT ALERTS & READ-ONLY STATE                                    */}
                {/* ================================================================== */}

                {(lateProject ||
                  Boolean(lateStages?.length) ||
                  Boolean(missingDue?.length) ||
                  projectLocked) && (
                  <div className="min-w-0 space-y-1.5 border-b border-slate-100 px-4 py-2.5 sm:px-5">
                    {/* Attention Indicators */}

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

                          {/* Project Deadline Alert */}

                          {lateProject && (
                            <button
                              type="button"
                              disabled={savingStatus}
                              onClick={() => chooseSection("schedule")}
                              className="text-start text-[11px] font-medium leading-5 text-rose-700 hover:underline disabled:opacity-50"
                            >
                              {tr(
                                "projects.overdueAlert",
                                "Project deadline has passed.",
                                "تم تجاوز موعد تسليم المشروع.",
                              )}
                            </button>
                          )}

                          {/* Overdue Stages */}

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

                              {tr(
                                "projects.overdueStages",
                                "Overdue stages",
                                "مراحل متأخرة",
                              )}
                            </button>
                          )}

                          {/* Missing Deadlines */}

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

                              {tr(
                                "projects.missingStageDates",
                                "Stages without deadlines",
                                "مراحل دون موعد انتهاء",
                              )}
                            </button>
                          )}
                        </div>

                        {/* Review Schedule */}

                        <button
                          type="button"
                          disabled={savingStatus}
                          onClick={() => chooseSection("schedule")}
                          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-blue-700 disabled:opacity-50"
                        >
                          {tr(
                            "projects.reviewSchedule",
                            "Review schedule",
                            "مراجعة المواعيد",
                          )}

                          <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                        </button>
                      </div>
                    )}

                    {/* Read-only Notice */}

                    {projectLocked && (
                      <div className="flex min-w-0 items-center gap-2 px-1 py-1 text-[11px] leading-5 text-slate-500">
                        <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />

                        <span>
                          {tr(
                            "projects.readOnly",
                            "Project is read only here.",
                            "المشروع للعرض فقط هنا.",
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* ================================================================== */}
                {/* PROJECT SECTION NAVIGATION                                         */}
                {/* ================================================================== */}

                <nav
                  aria-label={tr(
                    "projects.sections",
                    "Project sections",
                    "أقسام المشروع",
                  )}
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

            {/* Execution: stages and tasks on the same screen */}
            {section === "execution" && (
              <div
                className="min-w-0"
                style={{
                  containerType: "inline-size",
                  containerName: "project-execution-workspace",
                }}
              >
                <style>{`
                  .execution-workspace { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; align-items: start; }
                  .execution-sidebar-map[data-open="false"] { display: none; }
                  @container project-execution-workspace (min-width: 900px) {
                    .execution-workspace { grid-template-columns: 208px minmax(0, 1fr); }
                    .execution-mobile-picker { display: none; }
                    .execution-sidebar-map[data-open] { display: block; }
                  }
                  @container project-execution-workspace (min-width: 1200px) {
                    .execution-workspace { grid-template-columns: 232px minmax(0, 1fr); gap: 16px; }
                  }
                `}</style>
                <div className="execution-workspace min-w-0">
                  {/* Stage navigation: vertical chevrons on wide containers. */}
                  <aside
                    className="min-w-0 self-start bg-transparent"
                    aria-label={tr(
                      "projects.executionStages",
                      "Execution stages",
                      "مراحل التنفيذ",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2 px-1 pb-3 pt-1">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center text-blue-600">
                        <Layers3 className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="text-sm font-semibold leading-5 text-slate-900">
                          {tr(
                            "projects.executionStages",
                            "Execution stages",
                            "مراحل التنفيذ",
                          )}
                        </h2>
                        {stages && stages.length > 0 && (
                          <p className="text-[11px] leading-4 text-slate-500">
                            <bdi
                              dir="ltr"
                              className="font-semibold tabular-nums text-emerald-700"
                            >
                              {completed}/{stages.length}
                            </bdi>{" "}
                            {tr(
                              "projects.stages.completed",
                              "Completed",
                              "مكتملة",
                            )}
                          </p>
                        )}
                      </div>
                    </div>

                    {stages && stages.length > 0 && selected ? (
                      <>
                        {/* The compact picker is shown only when the sidebar would squeeze the tasks. */}
                        <div className="execution-mobile-picker flex min-w-0 flex-wrap items-center gap-2 px-1 pb-3">
                          <select
                            value={selected._id}
                            disabled={savingStatus}
                            aria-label={tr(
                              "projects.selectStage",
                              "Select stage",
                              "اختيار المرحلة",
                            )}
                            onChange={(event) => {
                              const stage = stages.find(
                                (s) => s._id === event.target.value,
                              );
                              if (stage && !savingStatus) select(stage);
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
                            {stagePickerOpen
                              ? tr(
                                  "projects.hideStages",
                                  "Hide stages",
                                  "إخفاء المراحل",
                                )
                              : tr(
                                  "projects.showStages",
                                  "Show stages",
                                  "عرض المراحل",
                                )}
                            <ChevronRight
                              className={`h-3.5 w-3.5 shrink-0 ${stagePickerOpen ? "-rotate-90" : "rotate-90"}`}
                            />
                          </button>
                        </div>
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
                          ? tr(
                              "projects.stagesUnavailableTitle",
                              "Stage data unavailable",
                              "بيانات المراحل غير متاحة",
                            )
                          : tr(
                              "projects.noStagesTitle",
                              "No execution stages",
                              "لا توجد مراحل تنفيذ",
                            )}
                      </p>
                    )}
                  </aside>

                  {/* Main working area: one stage header and its actual task list. */}
                  <div className="min-w-0 space-y-3">
                    {selected ? (
                      <>
                        <PortalCard>
                          <div className="min-w-0 px-3.5 py-3 sm:px-4">
                            <div className="flex min-w-0 flex-wrap items-start justify-between gap-2.5">
                              <div className="min-w-0 flex-[1_1_180px]">
                                <p className="text-[10px] font-medium leading-4 text-slate-500">
                                  {tr(
                                    "projects.selectedStage",
                                    "Selected stage",
                                    "المرحلة المحددة",
                                  )}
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
                            <dl className="mt-3 grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,135px),1fr))] gap-x-4 gap-y-2 border-t border-slate-100 pt-3">
                              {[
                                {
                                  label: tr(
                                    "projects.fields.startDate",
                                    "Start date",
                                    "تاريخ البدء",
                                  ),
                                  value: stageDate(selected.startDate, locale),
                                  Icon: CalendarDays,
                                  late: false,
                                },
                                {
                                  label: tr(
                                    "projects.fields.deadline",
                                    "Due date",
                                    "موعد الانتهاء",
                                  ),
                                  value: stageDate(selected.dueDate, locale),
                                  Icon: Flag,
                                  late: isStageOverdue(selected),
                                },
                                {
                                  label: tr(
                                    "projects.expectedDuration",
                                    "Expected duration",
                                    "المدة المتوقعة",
                                  ),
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
                                    className={`mt-0.5 h-4 w-4 shrink-0 ${late ? "text-rose-500" : "text-slate-400"}`}
                                  />
                                  <div className="min-w-0 flex-1">
                                    <dt className="text-[11px] leading-4 text-slate-500">
                                      {label}
                                    </dt>
                                    <dd
                                      className={`mt-0.5 text-xs font-semibold leading-5 [overflow-wrap:anywhere] ${late ? "text-rose-700" : "text-slate-800"}`}
                                    >
                                      {value}
                                    </dd>
                                    {late && (
                                      <p className="text-[10px] font-medium text-rose-700">
                                        {tr(
                                          "projects.stats.overdue",
                                          "Overdue",
                                          "متأخرة",
                                        )}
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
                                  {tr(
                                    "projects.stageNoDueDate",
                                    "No deadline has been set for this stage.",
                                    "لم يحدد موعد انتهاء لهذه المرحلة.",
                                  )}
                                </p>
                              )}
                          </div>
                          {/* Keep administrative actions secondary to the task list. */}
                          <div className="min-w-0 border-t border-slate-100 px-3.5 sm:px-4">
                            {canEditStage && (
                              <details
                                key={`status-${selected._id}-${selected.status}`}
                                className="group min-w-0 border-b border-slate-100"
                              >
                                <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 text-xs font-medium text-blue-700 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 [&::-webkit-details-marker]:hidden">
                                  <ChevronRight className="h-3.5 w-3.5 shrink-0 transition-transform rtl:rotate-180 group-open:rotate-90 rtl:group-open:rotate-90" />
                                  {tr(
                                    "projects.updateStageStatus",
                                    "Stage status",
                                    "حالة المرحلة",
                                  )}
                                  <span className="ms-auto text-[11px] font-normal text-slate-500">
                                    {tr("common.edit", "Edit", "تعديل")}
                                  </span>
                                </summary>
                                <div className="pb-3">
                                  <div className="max-w-lg min-w-0">
                                    <StatusEditor
                                      key={`${selected._id}-${selected.status}`}
                                      value={selected.status}
                                      options={Object.keys(stageStyles).map(
                                        (status) => ({
                                          value: status,
                                          label: stageLabel(status, tr),
                                        }),
                                      )}
                                      label={tr(
                                        "projects.updateStageStatus",
                                        "Stage status",
                                        "حالة المرحلة",
                                      )}
                                      disabled={refreshing || savingStatus}
                                      onSave={(next) =>
                                        saveStatus(() =>
                                          updatePortalStageStatus(
                                            project._id,
                                            selected._id,
                                            next,
                                            selected.status,
                                          ),
                                        )
                                      }
                                      tr={tr}
                                    />
                                  </div>
                                  <p className="mt-2 text-[11px] leading-5 text-slate-500">
                                    {tr(
                                      "projects.stageIndependent",
                                      "Changing stage status does not complete its tasks or start another stage automatically.",
                                      "تغيير حالة المرحلة لا يكمل مهامها ولا يشغّل المرحلة التالية تلقائياً.",
                                    )}
                                  </p>
                                </div>
                              </details>
                            )}
                            {!canEditStage &&
                              !projectLocked &&
                              !treeQuery.isFetching && (
                                <p className="border-b border-slate-100 py-2 text-[11px] leading-5 text-slate-500">
                                  {!portalProjectMutationsEnabled
                                    ? tr(
                                        "projects.statusReadOnly",
                                        "Status editing is not configured.",
                                        "تعديل الحالة غير مفعّل.",
                                      )
                                    : tr(
                                        "projects.stageStatusLimited",
                                        "Stage status editing requires manager access to its linked list.",
                                        "تعديل حالة المرحلة يتطلب صلاحية مدير على قائمتها المرتبطة.",
                                      )}
                                </p>
                              )}
                            <details
                              key={`details-${selected._id}`}
                              className="group min-w-0"
                            >
                              <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 text-xs font-medium text-slate-600 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 [&::-webkit-details-marker]:hidden">
                                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform rtl:rotate-180 group-open:rotate-90 rtl:group-open:rotate-90" />
                                {tr(
                                  "projects.stageDetails",
                                  "More stage details",
                                  "المزيد من تفاصيل المرحلة",
                                )}
                              </summary>
                              <dl className="pb-2">
                                <Field
                                  label={tr(
                                    "projects.maximumDuration",
                                    "Maximum duration",
                                    "المدة القصوى",
                                  )}
                                  value={duration(selected.maxDurationDays)}
                                />
                                <Field
                                  label={tr(
                                    "projects.completedAt",
                                    "Completed at",
                                    "تاريخ الإكمال",
                                  )}
                                  value={stageDate(
                                    selected.completedAt,
                                    locale,
                                  )}
                                />
                                <Field
                                  label={tr(
                                    "projects.description",
                                    "Description",
                                    "الوصف",
                                  )}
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
                        <div className="min-w-0">
                          {context ? (
                            <ProjectStageTasks
                              key={`${project._id}-${selected._id}-${getId(context.list)}`}
                              context={context}
                              locked={projectLocked}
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
                                    {tr(
                                      "common.loading",
                                      "Loading...",
                                      "جار التحميل...",
                                    )}
                                  </>
                                ) : (
                                  <>
                                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                                    {treeQuery.isError
                                      ? tr(
                                          "projects.treeFailed",
                                          "Unable to load task access. Try again.",
                                          "تعذر تحميل صلاحيات المهام. أعد المحاولة.",
                                        )
                                      : !getId(selected.externalListId)
                                        ? tr(
                                            "projects.noStageList",
                                            "This stage has no linked task list.",
                                            "لا توجد قائمة مهام مرتبطة بالمرحلة.",
                                          )
                                        : tr(
                                            "projects.listUnavailable",
                                            "Linked task list is unavailable or you do not have access.",
                                            "قائمة المهام المرتبطة غير متاحة أو لا تملك صلاحية الوصول.",
                                          )}
                                    {treeQuery.isError && (
                                      <button
                                        type="button"
                                        className={outline}
                                        onClick={() => void treeQuery.refetch()}
                                      >
                                        {tr(
                                          "common.retry",
                                          "Retry",
                                          "إعادة المحاولة",
                                        )}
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
                          {tr(
                            "projects.noSelectedStage",
                            "No stage available to manage.",
                            "لا توجد مرحلة متاحة للإدارة.",
                          )}
                        </div>
                      </PortalCard>
                    )}
                  </div>
                </div>
              </div>
            )}

            {section === "overview" && (
              <PortalCard>
                <div className="space-y-4 p-3 sm:p-4">
                  <Heading icon={<LayoutDashboard className="h-4 w-4" />}>
                    {tr(
                      "projects.overview",
                      "Project overview",
                      "نظرة عامة على المشروع",
                    )}
                  </Heading>
                  <div className={groupClass}>
                    <section className="min-w-0">
                      <Heading icon={<User className="h-4 w-4" />}>
                        {tr(
                          "projects.information",
                          "Project information",
                          "معلومات المشروع",
                        )}
                      </Heading>
                      {projectInfo}
                    </section>
                    <section className="min-w-0">
                      <Heading icon={<CalendarDays className="h-4 w-4" />}>
                        {tr(
                          "projects.keyDates",
                          "Key dates",
                          "المواعيد الرئيسية",
                        )}
                      </Heading>
                      {projectDates}
                    </section>
                  </div>
                  {projectStatusEditor ||
                    (!projectLocked && (
                      <p className="text-xs text-slate-500">
                        {tr(
                          "projects.statusReadOnly",
                          "Status editing is not configured.",
                          "تعديل الحالة غير مفعّل.",
                        )}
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
                    {tr(
                      "projects.manageExecution",
                      "Manage execution",
                      "إدارة التنفيذ",
                    )}
                    <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                  </button>
                </div>
              </PortalCard>
            )}

            {section === "schedule" && (
              <PortalCard>
                <div className="space-y-4 p-3 sm:p-4">
                  <Heading icon={<CalendarDays className="h-4 w-4" />}>
                    {tr(
                      "projects.schedule",
                      "Project schedule",
                      "الجدول الزمني للمشروع",
                    )}
                  </Heading>
                  {projectDates}
                  <div className="space-y-2">
                    <Heading icon={<Flag className="h-4 w-4" />}>
                      {tr(
                        "projects.stageSchedule",
                        "Stage schedule",
                        "مواعيد المراحل",
                      )}
                    </Heading>
                    {stages === null ? (
                      <p className="text-xs text-amber-700">
                        {tr(
                          "projects.stagesUnavailableTitle",
                          "Stage data unavailable",
                          "بيانات المراحل غير متاحة",
                        )}
                      </p>
                    ) : !stages.length ? (
                      <p className="text-xs text-slate-500">
                        {tr(
                          "projects.noStagesTitle",
                          "No execution stages",
                          "لا توجد مراحل تنفيذ",
                        )}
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
                                className={`text-[11px] ${isStageOverdue(s) ? "font-medium text-rose-600" : "text-slate-500"}`}
                              >
                                {isStageOverdue(s)
                                  ? tr(
                                      "projects.stats.overdue",
                                      "Overdue",
                                      "متأخرة",
                                    )
                                  : !s.dueDate
                                    ? tr(
                                        "projects.noDeadline",
                                        "No deadline",
                                        "دون موعد",
                                      )
                                    : duration(s.expectedDuration)}
                              </span>
                              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 rtl:rotate-180" />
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
    </Layout>
  );
}
