import { useEffect, useRef, useState } from "react";

import {
  ArrowRight,
  CheckCircle2,
  Lock,
  RefreshCw,
  Loader2,
} from "@/components/icons";

import { useGetAllTasksQuery } from "@/rtk/Tasks/tasksApi";

import { getId, projectStages } from "./ProjectExecution";

import type { PortalProject, ProjectStage } from "./ProjectExecution";

import { useUpdateMyProjectStageStatusMutation } from "@/rtk/CRM/projectApi";

// ======================================================
// API ERROR
// ======================================================

export function getApiErrorMessage(error: unknown): string {
  if (typeof error === "string") {
    return error;
  }

  if (!error || typeof error !== "object") {
    return "Unknown request error.";
  }

  const e = error as Record<string, any>;

  const data = e.data;

  const value =
    data?.message ||
    data?.error ||
    e.message ||
    e.error ||
    (typeof data === "string" ? data : "") ||
    "Unknown request error.";

  const message = (typeof value === "string" ? value : JSON.stringify(value))
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1000);

  const status = e.originalStatus ?? e.status;

  return status != null ? `[${status}] ${message}` : message;
}

// ======================================================
// CONSTANTS
// ======================================================

const OPEN_PROJECT_STATUSES = [
  "new",
  "planning",
  "in_progress",
  "waiting_client",
  "waiting_external",
  "final_review",
];

const RESOLVED_STAGE_STATUSES = ["completed", "skipped"];

// ======================================================
// TYPES
// ======================================================

export type TransitionPlan = {
  mode: "advance" | "resume";

  source: ProjectStage;

  next: ProjectStage | null;
};

type Props = {
  projectId: string;

  selectedId: string;

  plan: TransitionPlan;

  listId: string;

  disabled: boolean;

  refreshVersion: number;

  loadProject: () => Promise<PortalProject>;

  run: (work: () => Promise<void>) => Promise<void>;

  onSelect: (stage: ProjectStage) => void;
};

// ======================================================
// STAGE HELPERS
// ======================================================

const isResolvedStage = (stage: ProjectStage) =>
  RESOLVED_STAGE_STATUSES.includes(stage.status);

const isOpenProject = (project: PortalProject) =>
  OPEN_PROJECT_STATUSES.includes(project.status || "");

const sameStage = (a?: ProjectStage | null, b?: ProjectStage | null) =>
  a?._id === b?._id && getId(a?.externalListId) === getId(b?.externalListId);

// ======================================================
// GET TRANSITION PLAN
// ======================================================

export function getTransitionPlan(
  stages: ProjectStage[] | null,
  selectedId?: string,
): TransitionPlan | null {
  if (!stages?.length || !selectedId) {
    return null;
  }

  // ترتيب المراحل حسب order دون تعديل المصفوفة الأصلية.

  const sortedStages = [...stages].sort((a, b) => a.order - b.order);

  // التحقق من ترتيب المراحل.

  const invalidOrder = sortedStages.some(
    (stage, index) =>
      !Number.isFinite(stage.order) ||
      stage.order < 1 ||
      (index > 0 && stage.order <= sortedStages[index - 1].order),
  );

  if (invalidOrder) {
    return null;
  }

  // استبعاد المراحل المكتملة والمتجاوزة.

  const pendingStages = sortedStages.filter((stage) => !isResolvedStage(stage));

  if (!pendingStages.length) {
    return null;
  }

  const current = pendingStages[0];

  // السماح فقط بالتعامل مع أول مرحلة غير منتهية.

  if (current._id !== selectedId) {
    return null;
  }

  // لا نسمح بوجود مراحل أخرى قيد التنفيذ.

  const invalidFollowingStages = pendingStages
    .slice(1)
    .some((stage) => stage.status !== "not_started");

  if (invalidFollowingStages) {
    return null;
  }

  // ================================================
  // COMPLETE CURRENT STAGE
  // ================================================

  if (current.status === "in_progress") {
    return {
      mode: "advance",

      source: current,

      next: pendingStages[1] || null,
    };
  }

  // ================================================
  // START PENDING STAGE
  //
  // يشمل استكمال انتقال سابق أو بدء أول مرحلة.
  //
  // source هنا هي المرحلة المطلوب تشغيلها،
  // وليس المرحلة السابقة المكتملة.
  // ================================================

  if (current.status === "not_started") {
    return {
      mode: "resume",

      source: current,

      next: current,
    };
  }

  return null;
}

// ======================================================
// COMPARE TRANSITION PLANS
// ======================================================

const samePlan = (a: TransitionPlan | null, b: TransitionPlan): boolean => {
  if (!a) return false;

  return (
    a.mode === b.mode &&
    sameStage(a.source, b.source) &&
    sameStage(a.next, b.next)
  );
};

// ======================================================
// TASK RESPONSE
// ======================================================

function taskRows(response: any): any[] | null {
  const rows = Array.isArray(response) ? response : response?.data;

  if (!Array.isArray(rows)) {
    return null;
  }

  // عدم اعتماد نتيجة غير مكتملة بسبب Pagination.

  if (
    Number(response?.totalPages) > 1 ||
    Number(response?.total) > rows.length ||
    response?.hasMore === true ||
    response?.nextPage ||
    response?.nextCursor
  ) {
    return null;
  }

  return rows;
}

// ======================================================
// INSPECT TASKS AND SUBTASKS
// ======================================================

export function inspectStageTasks(active: unknown, archived: unknown) {
  const activeRows = taskRows(active);

  const archivedRows = taskRows(archived);

  if (!activeRows || !archivedRows) {
    return null;
  }

  const tasks = new Map<string, any>();

  const signature = (task: any) =>
    JSON.stringify([
      task.status,

      task.subTasks.map((sub: any) => [getId(sub), sub.status]).sort(),
    ]);

  // دمج المهام النشطة والمؤرشفة دون تكرار.

  for (const task of [...activeRows, ...archivedRows]) {
    const id = getId(task);

    if (
      !id ||
      typeof task.status !== "string" ||
      !Array.isArray(task.subTasks)
    ) {
      return null;
    }

    const invalidSubtasks = task.subTasks.some(
      (sub: any) => !getId(sub) || typeof sub.status !== "string",
    );

    if (invalidSubtasks) {
      return null;
    }

    const existing = tasks.get(id);

    if (existing && signature(existing) !== signature(task)) {
      return null;
    }

    tasks.set(id, task);
  }

  // Cancelled tasks do not hold a stage back (the server counts them the same way)
  const rows = [...tasks.values()].filter((task) => task.status !== "cancelled");

  const subtasks = rows.flatMap((task) => task.subTasks);

  const done = rows.filter((task) => task.status === "done").length;

  const subDone = subtasks.filter((task) => task.status === "done").length;

  return {
    total: rows.length,

    done,

    subTotal: subtasks.length,

    subDone,

    // الحفاظ على سياسة الفرونت السابقة:
    // وجود مهمة واحدة على الأقل وجميع المهام مكتملة.

    ready:
      rows.length > 0 && done === rows.length && subDone === subtasks.length,
  };
}

// ======================================================
// COMPONENT
// ======================================================

export default function StageTransition({
  projectId,
  selectedId,
  plan,
  listId,
  disabled,
  refreshVersion,
  loadProject,
  run,
  onSelect,
}: Props) {
  // ================================================
  // STATE
  // ================================================

  const [confirm, setConfirm] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const [refreshing, setRefreshing] = useState(false);

  const [refreshError, setRefreshError] = useState("");

  const busy = useRef(false);

  const lastVersion = useRef(refreshVersion);

  const isResume = plan.mode === "resume";

  const requiresTasks = plan.mode === "advance";

  // ================================================
  // TASK QUERIES
  // ================================================

  const options = {
    skip: !listId || !requiresTasks,

    refetchOnMountOrArgChange: true,

    refetchOnFocus: true,

    refetchOnReconnect: true,

    pollingInterval: 30000,
  };

  const active = useGetAllTasksQuery(
    {
      listId,
      includeArchived: false,
    },
    options,
  );

  const archived = useGetAllTasksQuery(
    {
      listId,
      includeArchived: true,
    },
    options,
  );

  const [updateStageStatus] = useUpdateMyProjectStageStatusMutation();

  // ================================================
  // REFRESH TASKS AFTER CHANGES
  // ================================================

  useEffect(() => {
    if (lastVersion.current === refreshVersion) {
      return;
    }

    lastVersion.current = refreshVersion;

    setConfirm(false);

    setRefreshError("");

    if (listId && requiresTasks) {
      void active.refetch();

      void archived.refetch();
    }
  }, [refreshVersion, listId, requiresTasks, active.refetch, archived.refetch]);

  // ================================================
  // TASK COUNTS
  // ================================================

  const fetching = requiresTasks && (active.isFetching || archived.isFetching);

  const failed = requiresTasks && (active.isError || archived.isError);

  const taskError = active.error || archived.error;

  const counts =
    requiresTasks && !failed
      ? inspectStageTasks(active.currentData, archived.currentData)
      : null;

  // ================================================
  // CAN EXECUTE
  // ================================================

  const ready =
    !disabled &&
    !submitting &&
    !refreshing &&
    !refreshError &&
    !fetching &&
    !failed &&
    (isResume || Boolean(listId && counts?.ready));

  // ================================================
  // BUTTON LABEL
  // ================================================

  const label = isResume
    ? "Start stage"
    : plan.next
      ? "Complete and advance"
      : "Complete final stage";

  // ================================================
  // REFRESH
  // ================================================

  const refresh = async () => {
    if (refreshing || submitting || disabled || busy.current) {
      return;
    }

    setRefreshing(true);

    setRefreshError("");

    setConfirm(false);

    try {
      await loadProject();

      if (requiresTasks && listId) {
        const [a, b] = await Promise.all([
          active.refetch(),
          archived.refetch(),
        ]);

        if (a.error) {
          throw a.error;
        }

        if (b.error) {
          throw b.error;
        }

        if (!inspectStageTasks(a.data, b.data)) {
          throw new Error("Cannot verify all tasks.");
        }
      }
    } catch (error) {
      setRefreshError(getApiErrorMessage(error));
    } finally {
      setRefreshing(false);
    }
  };

  // ================================================
  // VERIFY PROJECT
  // ================================================

  const verifyProject = (
    project: PortalProject,
    requireOpen = true,
  ): ProjectStage[] => {
    if (project._id !== projectId) {
      throw new Error("Project information changed.");
    }

    if (requireOpen && !isOpenProject(project)) {
      throw new Error("Project is not open for execution.");
    }

    const stages = projectStages(project);

    if (!stages?.length) {
      throw new Error("Project stages cannot be verified.");
    }

    return stages;
  };

  // ================================================
  // EXECUTE TRANSITION
  // ================================================

  const execute = async () => {
    if (!ready || busy.current) {
      return;
    }

    busy.current = true;

    setSubmitting(true);

    try {
      await run(async () => {
        let step = "Verify project";

        let completionVerified = false;

        try {
          // ========================================
          // 1. GET LATEST PROJECT
          // ========================================

          const latest = await loadProject();

          const latestStages = verifyProject(latest);

          const latestPlan = getTransitionPlan(latestStages, selectedId);

          if (!samePlan(latestPlan, plan)) {
            throw new Error(
              "Stage status or order changed. Refresh before continuing.",
            );
          }

          let nextStage = latestPlan?.next || null;

          let stagesAfterCompletion = latestStages;

          let projectAfterCompletion = latest;

          // ========================================
          // 2. COMPLETE CURRENT STAGE
          // ========================================

          if (plan.mode === "advance") {
            step = "Verify tasks and subtasks";

            const [a, b] = await Promise.all([
              active.refetch(),
              archived.refetch(),
            ]);

            if (a.error) {
              throw a.error;
            }

            if (b.error) {
              throw b.error;
            }

            const verifiedCounts = inspectStageTasks(a.data, b.data);

            if (!verifiedCounts?.ready) {
              throw new Error(
                "All tasks and subtasks must be completed first.",
              );
            }

            // ======================================
            // UPDATE CURRENT STAGE
            // PUT /projects/:projectId/stages/:id
            // ======================================

            step = "Complete current stage (PUT)";

            await updateStageStatus({
              projectId,

              stageId: plan.source._id,

              status: "completed",
            }).unwrap();

            // ======================================
            // VERIFY COMPLETION
            // ======================================

            step = "Verify completed stage (GET)";

            projectAfterCompletion = await loadProject();

            stagesAfterCompletion = verifyProject(
              projectAfterCompletion,
              false,
            );

            const completedStage = stagesAfterCompletion.find(
              (stage) => stage._id === plan.source._id,
            );

            if (completedStage?.status !== "completed") {
              throw new Error(
                "The refreshed project does not show the stage as completed.",
              );
            }

            completionVerified = true;

            // ======================================
            // FINAL STAGE
            // ======================================

            if (!nextStage) {
              const allResolved = stagesAfterCompletion.every(isResolvedStage);

              if (!allResolved) {
                throw new Error("Project stages changed. Refresh the project.");
              }

              // لا نغير حالة المشروع يدوياً هنا.
              // الباك مسؤول عن إعادة حساب Progress.

              return;
            }
          }

          // ========================================
          // 3. VERIFY NEXT STAGE
          // ========================================

          if (!nextStage) {
            return;
          }

          step = "Verify next stage";

          const refreshedNext = stagesAfterCompletion.find(
            (stage) => stage._id === nextStage?._id,
          );

          if (!refreshedNext || !sameStage(refreshedNext, nextStage)) {
            throw new Error("The next stage information changed.");
          }

          nextStage = refreshedNext;

          const nextPlan = getTransitionPlan(
            stagesAfterCompletion,
            nextStage._id,
          );

          // ========================================
          // ALREADY STARTED BY BACKEND
          // ========================================

          if (
            nextStage.status === "in_progress" &&
            nextPlan?.mode === "advance"
          ) {
            onSelect(nextStage);

            return;
          }

          // ========================================
          // CHECK BEFORE START
          // ========================================

          if (!isOpenProject(projectAfterCompletion)) {
            throw new Error("The project is no longer open for execution.");
          }

          if (
            nextStage.status !== "not_started" ||
            nextPlan?.mode !== "resume"
          ) {
            throw new Error("The next stage cannot be started.");
          }

          // ========================================
          // 4. START NEXT STAGE
          // ========================================

          step = "Start stage (PUT)";

          await updateStageStatus({
            projectId,

            stageId: nextStage._id,

            status: "in_progress",

            // الحفاظ على تاريخ البداية الموجود.
            // وإضافة التاريخ فقط إذا كان غير موجود.

            ...(!nextStage.startDate
              ? {
                  startDate: new Date().toISOString(),
                }
              : {}),
          }).unwrap();

          // ========================================
          // 5. VERIFY START
          // ========================================

          step = "Verify started stage (GET)";

          const freshProject = await loadProject();

          const freshStages = verifyProject(freshProject);

          const started = freshStages.find(
            (stage) => stage._id === nextStage?._id,
          );

          const verifiedPlan = getTransitionPlan(freshStages, nextStage._id);

          if (
            started?.status !== "in_progress" ||
            verifiedPlan?.mode !== "advance"
          ) {
            throw new Error(
              "The refreshed project does not show the stage as active.",
            );
          }

          // ========================================
          // 6. SELECT STARTED STAGE
          // ========================================

          onSelect(started);
        } catch (error) {
          // إذا اكتملت المرحلة الأولى وفشل تشغيل التالية،
          // نعرض المرحلة التالية للسماح باستكمال الانتقال.

          if (completionVerified && plan.next) {
            onSelect(plan.next);
          }

          // لا نكرر التحديث تلقائياً ولا ننفذ rollback.

          throw new Error(
            `${step}: ${getApiErrorMessage(error)} ` +
              "Refresh the project before retrying.",
          );
        }
      });
    } finally {
      busy.current = false;

      setSubmitting(false);

      setConfirm(false);
    }
  };

  // ================================================
  // STATUS MESSAGE
  // ================================================

  const statusMessage = submitting
    ? "Saving stage information..."
    : refreshing
      ? "Refreshing project..."
      : refreshError
        ? refreshError
        : fetching
          ? "Checking tasks..."
          : disabled
            ? "Finish the current operation first."
            : isResume
              ? "This stage is ready to start."
              : failed || !counts
                ? taskError
                  ? getApiErrorMessage(taskError)
                  : "Cannot verify all tasks. Refresh and retry."
                : !counts.total
                  ? "Add at least one task."
                  : !counts.ready
                    ? "Complete all tasks and subtasks first."
                    : "All tasks are completed. Ready for approval.";

  // ================================================
  // RENDER
  // ================================================

  return (
    <div className="space-y-3 border-b border-slate-100 py-3">
      {/* ============================================ */}
      {/* HEADER                                       */}
      {/* ============================================ */}

      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-semibold text-slate-800">
          {isResume ? "Stage activation" : "Stage completion"}
        </h4>

        <button
          type="button"
          disabled={fetching || refreshing || disabled || submitting}
          onClick={() => void refresh()}
          aria-label="Refresh stage"
          className="
            inline-flex h-7 w-7
            items-center justify-center
            rounded-md text-slate-500
            hover:bg-slate-100
            disabled:opacity-50
          "
        >
          <RefreshCw
            className={`
              h-3.5 w-3.5
              ${fetching || refreshing ? "animate-spin" : ""}
            `}
          />
        </button>
      </div>

      {/* ============================================ */}
      {/* RESUME INFORMATION                           */}
      {/* ============================================ */}

      {isResume && (
        <div className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2">
          <p className="text-xs leading-5 text-blue-700">
            This stage has not started yet. Start it to continue project
            execution.
          </p>
        </div>
      )}

      {/* ============================================ */}
      {/* TASK COUNTERS                                */}
      {/* ============================================ */}

      {requiresTasks && counts && (
        <div className="grid grid-cols-2 gap-2">
          <div className="min-w-0 rounded-lg border border-slate-200 p-2.5">
            <span className="text-[11px] text-slate-500">Tasks</span>

            <div
              dir="ltr"
              className="mt-1 text-sm font-semibold tabular-nums text-slate-800"
            >
              {counts.done}
              <span className="font-normal text-slate-400">
                /{counts.total}
              </span>
            </div>

            <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{
                  width: `${
                    counts.total ? (counts.done / counts.total) * 100 : 0
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="min-w-0 rounded-lg border border-slate-200 p-2.5">
            <span className="text-[11px] text-slate-500">Subtasks</span>

            <div
              dir="ltr"
              className="mt-1 text-sm font-semibold tabular-nums text-slate-800"
            >
              {counts.subDone}
              <span className="font-normal text-slate-400">
                /{counts.subTotal}
              </span>
            </div>

            <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{
                  width: `${
                    counts.subTotal
                      ? (counts.subDone / counts.subTotal) * 100
                      : 100
                  }%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* NEXT STAGE                                   */}
      {/* ============================================ */}

      {!isResume && plan.next && (
        <div className="flex min-w-0 items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2">
          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />

          <div className="min-w-0 flex-1">
            <div className="text-[10px] text-slate-500">Next stage</div>

            <div className="break-words text-xs font-semibold text-slate-700">
              <bdi>{plan.next.name}</bdi>
            </div>
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* VALIDATION STATUS                            */}
      {/* ============================================ */}

      <p
        role="status"
        className={`
          flex items-start gap-1.5
          text-xs leading-5
          ${
            ready
              ? "text-emerald-700"
              : refreshError || failed
                ? "text-rose-600"
                : "text-slate-500"
          }
        `}
      >
        {submitting || refreshing || fetching ? (
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
        ) : ready ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        )}

        <span className="min-w-0 break-words">{statusMessage}</span>
      </p>

      {/* ============================================ */}
      {/* CONFIRMATION                                 */}
      {/* ============================================ */}

      {confirm ? (
        <div className="space-y-3 rounded-lg border border-slate-200 p-3">
          <p className="text-xs leading-5 text-slate-700">
            {isResume
              ? "Confirm starting this stage?"
              : plan.next
                ? "Complete this stage and start the next stage?"
                : "Confirm completing the final stage?"}
          </p>

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setConfirm(false)}
              className="
                rounded-md border
                border-slate-200
                px-3 py-1.5 text-xs
                text-slate-600
                hover:bg-slate-50
                disabled:opacity-50
              "
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={!ready}
              onClick={() => void execute()}
              className="
                inline-flex items-center gap-1.5
                rounded-md bg-blue-600
                px-3 py-1.5 text-xs
                font-semibold text-white
                hover:bg-blue-700
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm
            </button>
          </div>
        </div>
      ) : (
        /* ========================================== */
        /* PRIMARY ACTION                             */
        /* ========================================== */

        <button
          type="button"
          disabled={!ready}
          onClick={() => setConfirm(true)}
          className="
            inline-flex min-h-9 w-full
            items-center justify-center
            gap-2 rounded-lg
            bg-blue-600 px-3 py-2
            text-xs font-semibold text-white
            transition-colors
            hover:bg-blue-700
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          <span>{label}</span>

          <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      )}
    </div>
  );
}
