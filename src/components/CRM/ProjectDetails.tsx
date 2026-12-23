import { useCallback, useRef, useState } from "react";
import { usePageHeader } from "@/hooks/usePageHeader";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Link, useParams, useSearchParams } from "react-router-dom";

import {
  AlertCircle,
  ArrowUpRight,
  FolderKanban,
  Loader2,
  RefreshCw,
  Info,
  Lock,
  PackageCheck,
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
  projectStages,
  projectStatusLabel,
  stageDate,
  isStageOverdue,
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
import ConfirmDialog from "./ConfirmDialog";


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
  // STAGE CONTEXT
  // ====================================================

  const context =
    project && !treeQuery.isError && !error
      ? getStageContext(tree, project, selected)
      : null;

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

  // The stage the project is on: the first one that is not finished
  const current = [...(stages ?? [])]
    .sort((a, b) => a.order - b.order)
    .find((s) => !["completed", "skipped"].includes(s.status));

  const plan = getTransitionPlan(stages, current?._id);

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

  const [tasksVersion, setTasksVersion] = useState(0);

  const onTasksChanged = useCallback(() => setTasksVersion((v) => v + 1), []);

  const [refreshing, setRefreshing] = useState(false);

  const [savingStatus, setSavingStatus] = useState(false);

  const [updateError, setUpdateError] = useState("");

  const [refreshVersion, setRefreshVersion] = useState(0);

  const requestBusy = useRef(false);

  // ====================================================
  // STAGE SELECTION AND WINDOWS
  // ====================================================

  const select = (stage: ProjectStage) => {
    const q = new URLSearchParams(params);
    q.set("stageId", stage._id);
    q.delete("section");
    q.delete("date");
    setParams(q, { replace: true });
  };

  const [dialog, setDialog] = useState<"" | "details" | "team" | "stage">("");

  const [pending, setPending] = useState<"" | "review" | "deliver">("");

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
    refreshing || savingStatus || isUpdatingProjectStatus;

  // ====================================================
  // MARK PROJECT AS DELIVERED
  // ====================================================

  const markAsDelivered = async () => {
    if (!canDeliverProject || deliveryBusy || requestBusy.current) {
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
  // FINAL REVIEW
  // ====================================================

  const moveToFinalReview = async () => {
    if (!project || !canEditProject || deliveryBusy || requestBusy.current) return;
    await saveStatus(async () => {
      await updateProjectStatus({
        projectId: project._id,
        status: "final_review",
        previousStatus: project.status!,
      }).unwrap();
    });
  };

  // Stage whose "new task" window was asked for from the steps above
  const [addTaskFor, setAddTaskFor] = useState("");

  const addTask = () => {
    if (!current) return;
    setAddTaskFor(current._id);
    showTasks();
  };

  const showTasks = () => {
    if (!current) return;
    select(current);
    window.setTimeout(
      () => document.getElementById("stage-work")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      50,
    );
  };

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

  // ====================================================
  // PROJECT NAVIGATION
  // ====================================================

  usePageHeader(project?.title || t("projectDetails.back"), project?.number || undefined);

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
          refreshing || savingStatus || isUpdatingProjectStatus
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
  // RENDER
  // ====================================================

  return (
    <>
      <main
        dir={isArabic ? "rtl" : "ltr"}
        className="w-full min-w-0 space-y-3 py-4 sm:py-5"
      >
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
            {/* ---------- SUMMARY: where the project stands ---------- */}
            <section className="surface rounded-[22px] bg-white p-4">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <div className="flex min-w-0 items-baseline gap-2 max-md:hidden">
                  <h1 dir="auto" className="min-w-0 text-section font-semibold text-foreground [overflow-wrap:anywhere]">
                    {project.title || "—"}
                  </h1>
                  <bdi dir="ltr" className="shrink-0 text-caption font-semibold text-slate-400">
                    {project.number}
                  </bdi>
                </div>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-1 text-caption font-semibold ring-1 ${statusColor(
                    project.status,
                  )}`}
                >
                  {projectStatusLabel(project.status, tr)}
                </span>
                {projectStatusEditor}

                <div className="ms-auto flex flex-wrap items-center gap-1">
                  <button type="button" className={outline} onClick={() => setDialog("details")}>
                    <Info className="h-4 w-4" />
                    {t("projectDetails.tabs.details")}
                  </button>
                  <button type="button" className={outline} onClick={() => setDialog("team")}>
                    <Users className="h-4 w-4" />
                    {t("projectDetails.tabs.team")}
                  </button>
                  {folderLink && (
                    <Link to={folderLink} className={outline}>
                      <FolderKanban className="h-4 w-4" />
                      {t("projectDetails.folder")}
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" />
                    </Link>
                  )}
                  <button
                    type="button"
                    aria-label={t("projectDetails.refresh")}
                    title={t("projectDetails.refresh")}
                    className={`${outline} h-9 w-9 shrink-0 !p-0`}
                    disabled={refreshing || savingStatus || loading}
                    onClick={() => void refresh()}
                  >
                    <RefreshCw className={`h-4 w-4 shrink-0 ${refreshing ? "animate-spin" : ""}`} />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-10 gap-y-3 border-t border-slate-200/70 pt-3">
                <dl className="contents">
                  {[
                    [t("projectDetails.client"), <bdi key="c">{projectClient(project)}</bdi>],
                    [
                      t("projectDetails.manager"),
                      relationName(project.managerId) ? (
                        <span key="m" className="inline-flex min-w-0 items-center gap-1.5">
                          <PersonAvatar
                            name={relationName(project.managerId)}
                            image={(project.managerId as any)?.profileImage}
                            className="h-5 w-5"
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
                      <div key={String(label)} className="min-w-0">
                        <dt className="text-caption text-slate-500">{label}</dt>
                        <dd className="text-label font-semibold text-foreground [overflow-wrap:anywhere]">{value}</dd>
                      </div>
                    ))}
                </dl>

                <div className="min-w-[220px] flex-1">
                  {(() => {
                    const deadline = deadlineOf(project as any, today, t);
                    const late = deadline.tone.includes("red");
                    return (
                      <div className="flex items-baseline justify-between gap-3 text-caption">
                        <span className="text-slate-500">
                          {t("projectDetails.m.progress")}{" "}
                          <bdi dir="ltr" className="text-label font-semibold tabular-nums text-foreground">
                            {progress === null ? "—" : `${progress}%`}
                          </bdi>
                        </span>
                        <span className={`font-medium ${late ? "text-red-600" : "text-slate-500"}`}>{deadline.text}</span>
                      </div>
                    );
                  })()}
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress ?? 0}
                    className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200"
                  >
                    <div className="h-full rounded-full bg-brand animate-bar max-md:bg-[hsl(223_52%_42%)] ltr:origin-left rtl:origin-right" style={{ width: `${progress ?? 0}%` }} />
                  </div>
                </div>
              </div>
            </section>

            {/* ---------- NOW: the one thing to do next ---------- */}
            {["cancelled", "closed"].includes(project.status || "") ? (
              <ProjectLockNote
                lock={{ status: project.status!, date: (project as any).cancelledAt, reason: (project as any).cancelReason }}
              />
            ) : project.status === "delivered" ? (
              <div role="status" className="flex items-start gap-3 rounded-[22px] bg-emerald-50 p-4 text-emerald-800 sm:p-5">
                <PackageCheck className="mt-0.5 h-5 w-5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-body font-semibold">{t("projectDetails.done.delivered")}</p>
                  <p className="mt-0.5 text-label text-emerald-700">
                    {project.actualDeliveryDate
                      ? t("projectDetails.done.deliveredOn", { date: stageDate(project.actualDeliveryDate, locale) })
                      : t("projectDetails.done.marked")}
                  </p>
                </div>
              </div>
            ) : (
              <section className="surface rounded-[22px] bg-white p-4">
                {(projectLocked || allStagesCompleted || !current) && (
                  <p className="text-caption font-semibold uppercase text-primary">{t("projectDetails.now.title")}</p>
                )}

                {projectLocked ? (
                  <p className="mt-2 flex items-center gap-2 text-label text-slate-500">
                    <Lock className="h-4 w-4 shrink-0" />
                    {t("projectDetails.readOnlyProject")}
                  </p>
                ) : allStagesCompleted ? (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h2 className="text-section font-semibold text-foreground">
                        {skippedCount ? t("projectDetails.done.required") : t("projectDetails.done.all")}
                      </h2>
                      <p className="mt-1 text-label text-slate-500">
                        {canDeliverProject ? t("projectDetails.done.review") : t("projectDetails.now.reviewHint")}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={deliveryBusy || Boolean(error)}
                      onClick={() => setPending(canDeliverProject ? "deliver" : "review")}
                      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 text-label font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deliveryBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <PackageCheck className="h-4 w-4" />
                      )}
                      {canDeliverProject ? t("projectDetails.markDelivered") : t("projectDetails.now.moveReview")}
                    </button>
                  </div>
                ) : current ? (
                  <>
                    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="text-caption font-semibold uppercase text-primary">{t("projectDetails.now.title")}</p>
                      <span aria-hidden="true" className="h-4 w-px bg-slate-200 max-sm:hidden" />
                      <h2 className="min-w-0 text-section font-semibold text-foreground [overflow-wrap:anywhere]">
                        <bdi>{current.name}</bdi>
                      </h2>
                      <span className="text-label font-medium text-slate-400">
                        {t("projectDetails.now.stageOf", {
                          n: (stages?.findIndex((s) => s._id === current._id) ?? 0) + 1,
                          total: stages?.length,
                        })}
                      </span>
                      <span className="ms-auto text-label text-slate-500">
                        {stageDate(current.startDate, locale)} – {stageDate(current.dueDate, locale)}
                        {isStageOverdue(current) && (
                          <span className="ms-2 font-semibold text-red-600">{t("projectDetails.overdueWord")}</span>
                        )}
                      </span>
                    </div>
                    <div className="mt-3">
                      {canEditStage && plan && sourceContext ? (
                        <StageTransition
                          key={`${project._id}-${current._id}-${plan.mode}`}
                          projectId={project._id}
                          selectedId={current._id}
                          plan={plan}
                          listId={getId(sourceContext.list)}
                          disabled={refreshing || savingStatus || treeQuery.isFetching}
                          refreshVersion={refreshVersion + tasksVersion}
                          loadProject={loadProjectForTransition}
                          run={saveStatus}
                          onSelect={select}
                          onShowTasks={showTasks}
                          onAddTask={addTask}
                        />
                      ) : (
                        <p role="status" className="flex items-start gap-2 text-label text-slate-500">
                          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                          {stageBlocker || t("projectDetails.cannotReady")}
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="mt-2 text-label text-slate-500">{t("projectDetails.noStageManage")}</p>
                )}
              </section>
            )}

            {/* ---------- STAGES AND THEIR TASKS ---------- */}
            {stages === null ? (
              <p className="text-label text-amber-700">{t("projectDetails.stageUnavailable")}</p>
            ) : !selected ? (
              <p className="text-label text-slate-500">{t("projectDetails.noStages")}</p>
            ) : (
              <section id="stage-work" className="surface min-w-0 scroll-mt-20 space-y-3 rounded-[22px] bg-white p-4">
                <StageTrack
                  stages={stages}
                  selectedId={selected._id}
                  disabled={savingStatus}
                  locale={locale}
                  onSelect={(stage) => {
                    if (!savingStatus) select(stage);
                  }}
                />

                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  {/* The current stage is already described above; say this only for another one */}
                  {selected._id !== current?._id && (
                    <>
                      <StageBadge status={selected.status} tr={tr} />
                      <span className="text-label text-slate-500">
                        {selected.status === "completed" && selected.completedAt
                          ? t("projectDetails.completedOn", { date: stageDate(selected.completedAt, locale) })
                          : `${stageDate(selected.startDate, locale)} – ${stageDate(selected.dueDate, locale)}`}
                      </span>
                      {current && (
                        <button type="button" className="text-label font-semibold text-primary underline" onClick={() => select(current)}>
                          {t("projectDetails.backToCurrent")}
                        </button>
                      )}
                    </>
                  )}
                  <button
                    type="button"
                    className="ms-auto inline-flex min-h-9 items-center gap-1.5 text-label font-semibold text-slate-500 hover:text-primary"
                    onClick={() => setDialog("stage")}
                  >
                    <Info className="h-4 w-4" />
                    {t("projectDetails.stageInfo")}
                  </button>
                </div>

                {context ? (
                  <StageTasks
                    key={`${project._id}-${selected._id}-${getId(context.list)}`}
                    context={context}
                    stageName={selected.name}
                    locked={projectLocked || !["not_started", "in_progress"].includes(selected.status) || savingStatus}
                    planning={selected.status === "not_started"}
                    onTasksChanged={onTasksChanged}
                    addRequested={addTaskFor === selected._id}
                    onAddOpened={() => setAddTaskFor("")}
                    refreshVersion={refreshVersion}
                  />
                ) : (
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-4 text-label text-slate-600">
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
                )}
              </section>
            )}

            {/* ---------- WINDOWS ---------- */}
            <Dialog open={Boolean(dialog)} onOpenChange={(open) => !open && setDialog("")}>
              <DialogContent
                dir={isArabic ? "rtl" : "ltr"}
                aria-describedby={undefined}
                className={`max-h-[85vh] overflow-y-auto rounded-[28px] p-6 [&>*]:min-w-0 ${dialog === "team" ? "max-w-2xl" : "max-w-lg"}`}
              >
                <DialogHeader>
                  <DialogTitle className="text-section font-semibold">
                    {dialog === "team"
                      ? t("projectDetails.tabs.team")
                      : dialog === "stage"
                        ? selected?.name
                        : t("projectDetails.projectInfo")}
                  </DialogTitle>
                </DialogHeader>

                {dialog === "team" && (
                  <ProjectMonitoring
                    key={`team-${project._id}-${refreshVersion}-${tasksVersion}`}
                    projectId={project._id}
                  />
                )}

                {dialog === "stage" && selected && (
                  <dl>
                    <Field label={t("projectDetails.startDate")} value={stageDate(selected.startDate, locale)} />
                    <Field label={t("projectDetails.dueDate")} value={stageDate(selected.dueDate, locale)} />
                    <Field label={t("projectDetails.expected")} value={duration(selected.expectedDuration)} />
                    <Field label={t("projectDetails.maxDuration")} value={duration(selected.maxDurationDays)} />
                    {selected.completedAt && (
                      <Field label={t("projectDetails.completedAt")} value={stageDate(selected.completedAt, locale)} />
                    )}
                    {selected.description && (
                      <Field
                        label={t("projectDetails.descriptionLabel")}
                        value={<span dir="auto" className="whitespace-pre-line">{selected.description}</span>}
                      />
                    )}
                  </dl>
                )}

                {dialog === "details" && (
                  <>
                    <dl>
                      {[
                        [t("projectDetails.f.contract"), typeof project.contractId === "object" ? project.contractId?.number || project.contractId?.title : ""],
                        [t("projectDetails.f.pipeline"), relationName(project.pipelineId)],
                        [t("projectDetails.f.owner"), relationName(project.ownerId)],
                        [t("projectDetails.f.delivery"), project.actualDeliveryDate ? stageDate(project.actualDeliveryDate, locale) : ""],
                        [t("projectDetails.f.closed"), project.closedAt ? stageDate(project.closedAt, locale) : ""],
                      ]
                        .filter(([, value]) => Boolean(value))
                        .map(([label, value]) => (
                          <Field key={String(label)} label={String(label)} value={<bdi>{value}</bdi>} />
                        ))}
                    </dl>
                    {project.description && (
                      <p dir="auto" className="whitespace-pre-line text-body text-slate-700 [overflow-wrap:anywhere]">
                        {project.description}
                      </p>
                    )}
                  </>
                )}
              </DialogContent>
            </Dialog>

            <ConfirmDialog
              open={Boolean(pending)}
              title={pending === "deliver" ? t("projectDetails.markDelivered") : t("projectDetails.now.moveReview")}
              message={pending === "deliver" ? t("projectDetails.deliverConfirm") : t("projectDetails.now.reviewConfirm")}
              disabled={deliveryBusy}
              onClose={() => setPending("")}
              onConfirm={() => {
                const action = pending;
                setPending("");
                void (action === "deliver" ? markAsDelivered() : moveToFinalReview());
              }}
            />
          </>
        )}

</main>
    </>
  );
}
