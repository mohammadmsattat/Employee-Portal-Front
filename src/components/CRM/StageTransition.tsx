import { useEffect, useRef, useState, type ReactNode } from "react";
import i18n from "i18next";
import { useTranslation } from "react-i18next";

import {
  ArrowRight,
  CheckCircle2,
  Lock,
  Loader2,
} from "@/components/icons";

import { useGetAllTasksQuery } from "@/rtk/Tasks/tasksApi";

import { getId, projectStages } from "./ProjectExecution";

import type { PortalProject, ProjectStage } from "./ProjectExecution";

import ConfirmDialog from "./ConfirmDialog";
import { useUpdateMyProjectStageStatusMutation } from "@/rtk/CRM/projectApi";

// ======================================================
// API ERROR
// ======================================================

export function getApiErrorMessage(error: unknown): string {
  if (typeof error === "string") {
    return error;
  }

  if (!error || typeof error !== "object") {
    return i18n.t("stageTransition.e.unknown");
  }

  const e = error as Record<string, any>;

  const data = e.data;

  const value =
    data?.message ||
    data?.error ||
    e.message ||
    e.error ||
    (typeof data === "string" ? data : "") ||
    i18n.t("stageTransition.e.unknown");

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

  onShowTasks?: () => void;

  onAddTask?: () => void;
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

  const rows = [...tasks.values()];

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
  onShowTasks,
  onAddTask,
}: Props) {
  const { t, i18n } = useTranslation();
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
    !failed &&
    (isResume || Boolean(listId && counts?.ready));

  // ================================================
  // BUTTON LABEL
  // ================================================

  // The first stage of a future project waits for its date and can be started early
  const startsOn = isResume && plan.source.autoStart ? plan.source.startDate : null;

  const label = startsOn
    ? t("stageTransition.startNow")
    : isResume
    ? t("stageTransition.start")
    : plan.next
      ? t("stageTransition.advance")
      : t("stageTransition.final");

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
          throw new Error(t("stageTransition.e.tasks"));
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
      throw new Error(t("stageTransition.e.changed"));
    }

    if (requireOpen && !isOpenProject(project)) {
      throw new Error(t("stageTransition.e.notOpen"));
    }

    const stages = projectStages(project);

    if (!stages?.length) {
      throw new Error(t("stageTransition.e.stages"));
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
        let step = t("stageTransition.s.project");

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
              t("stageTransition.e.order"),
            );
          }

          let nextStage = latestPlan?.next || null;

          let stagesAfterCompletion = latestStages;

          let projectAfterCompletion = latest;

          // ========================================
          // 2. COMPLETE CURRENT STAGE
          // ========================================

          if (plan.mode === "advance") {
            step = t("stageTransition.s.tasks");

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
                t("stageTransition.e.allDone"),
              );
            }

            // ======================================
            // UPDATE CURRENT STAGE
            // PUT /projects/:projectId/stages/:id
            // ======================================

            step = t("stageTransition.s.complete");

            await updateStageStatus({
              projectId,

              stageId: plan.source._id,

              status: "completed",
            }).unwrap();

            // ======================================
            // VERIFY COMPLETION
            // ======================================

            step = t("stageTransition.s.verifyComplete");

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
                t("stageTransition.e.notCompleted"),
              );
            }

            completionVerified = true;

            // ======================================
            // FINAL STAGE
            // ======================================

            if (!nextStage) {
              const allResolved = stagesAfterCompletion.every(isResolvedStage);

              if (!allResolved) {
                throw new Error(t("stageTransition.e.stagesChanged"));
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

          step = t("stageTransition.s.verifyNext");

          const refreshedNext = stagesAfterCompletion.find(
            (stage) => stage._id === nextStage?._id,
          );

          if (!refreshedNext || !sameStage(refreshedNext, nextStage)) {
            throw new Error(t("stageTransition.e.nextChanged"));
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
            throw new Error(t("stageTransition.e.closed"));
          }

          if (
            nextStage.status !== "not_started" ||
            nextPlan?.mode !== "resume"
          ) {
            throw new Error(t("stageTransition.e.cannotStart"));
          }

          // ========================================
          // 4. START NEXT STAGE
          // ========================================

          step = t("stageTransition.s.start");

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

          step = t("stageTransition.s.verifyStart");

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
              t("stageTransition.e.notActive"),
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
              t("stageTransition.e.retry"),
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
    ? t("stageTransition.m.saving")
    : refreshing
      ? t("stageTransition.m.refreshing")
      : refreshError
        ? refreshError
        : fetching
          ? t("stageTransition.m.checking")
          : disabled
            ? t("stageTransition.m.busy")
            : isResume
              ? t("stageTransition.m.ready")
              : failed || !counts
                ? taskError
                  ? getApiErrorMessage(taskError)
                  : t("stageTransition.m.cannot")
                : !counts.total
                  ? t("stageTransition.m.addTask")
                  : !counts.ready
                    ? t("stageTransition.m.left", {
                        tasks: counts.total - counts.done,
                        subtasks: counts.subTotal - counts.subDone,
                      })
                    : t("stageTransition.m.allDone");

  // ================================================
  // RENDER
  // ================================================

  const meter = (label: string, done: number, total: number, empty100 = false) => (
    <div className="min-w-[110px]">
      <div className="flex items-baseline justify-between gap-3 text-caption text-slate-500">
        <span>{label}</span>
        <span dir="ltr" className="text-label font-semibold tabular-nums text-slate-800">
          {done}
          <span className="font-normal text-slate-400">/{total}</span>
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-emerald-500 transition-all"
          style={{ width: `${total ? (done / total) * 100 : empty100 ? 100 : 0}%` }}
        />
      </div>
    </div>
  );


  const primaryButton =
    "inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 text-label font-semibold text-white transition hover:bg-portal-hover disabled:cursor-not-allowed disabled:opacity-50 shadow-pill";

  const action = (
    <>
      <button type="button" disabled={!ready} onClick={() => setConfirm(true)} className={primaryButton}>
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        <span>{label}</span>
        <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" />
      </button>
      <ConfirmDialog
        open={confirm}
        title={label}
        message={isResume ? t("stageTransition.c.start") : plan.next ? t("stageTransition.c.advance") : t("stageTransition.c.final")}
        busy={submitting}
        disabled={!ready}
        onClose={() => setConfirm(false)}
        onConfirm={() => void execute()}
      />
    </>
  );

  // Only problems are written out; the quiet re-check of the tasks stays invisible
  const notice = refreshError || failed;

  const noticeLine = (
    <p
      role="status"
      className={`flex items-start gap-2 text-label leading-5 ${refreshError || failed ? "text-rose-600" : "text-slate-500"}`}
    >
      {submitting || refreshing || fetching ? (
        <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
      ) : (
        <Lock className="mt-0.5 h-4 w-4 shrink-0" />
      )}
      <span className="min-w-0 break-words">{statusMessage}</span>
      {(refreshError || failed) && (
        <button type="button" disabled={refreshing || submitting || disabled} onClick={() => void refresh()} className="shrink-0 font-semibold underline">
          {t("stageTransition.refresh")}
        </button>
      )}
    </p>
  );

  if (isResume) {
    return (
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 rounded-xl bg-blue-50 px-3 py-2 text-label leading-5 text-blue-700">
          {startsOn
            ? t("stageTransition.startsOn", { date: new Date(startsOn).toLocaleDateString(i18n.language, { timeZone: "UTC" }) })
            : t("stageTransition.resumeInfo")}
        </p>
        {action}
        {notice && <div className="w-full">{noticeLine}</div>}
      </div>
    );
  }

  const total = counts?.total ?? 0;
  const hasTasks = total > 0;
  const finished = Boolean(counts?.ready);
  // 1: add tasks, 2: finish them, 3: complete the stage
  const step = !hasTasks ? 1 : !finished ? 2 : 3;

  const box = (number: number, title: string, children: ReactNode) => {
    const done = number < step;
    const active = number === step;
    return (
      <li className={`flex min-w-0 flex-col gap-2 rounded-2xl p-3 ${active ? "bg-blue-50 ring-1 ring-blue-200" : "bg-slate-50"}`}>
        <div className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-caption font-semibold ${
              done ? "bg-emerald-500 text-white" : active ? "bg-primary text-white" : "bg-white text-slate-400"
            }`}
          >
            {done ? <CheckCircle2 className="h-4 w-4" /> : <bdi>{number}</bdi>}
          </span>
          <p className={`text-label font-semibold ${active || done ? "text-foreground" : "text-slate-400"}`}>{title}</p>
        </div>
        {children}
      </li>
    );
  };

  const hint = "text-label leading-5 text-slate-600";
  const tasksButton = (text: string, main: boolean) =>
    onShowTasks && (
      <button
        type="button"
        onClick={onShowTasks}
        className={`mt-auto self-start ${
          main ? primaryButton : "inline-flex min-h-9 items-center rounded-full bg-white px-4 text-label font-semibold text-foreground hover:bg-slate-100"
        }`}
      >
        {text}
      </button>
    );

  return (
    <div className="min-w-0 space-y-2">
      <ol className="grid min-w-0 gap-2 md:grid-cols-3">
        {box(
          1,
          t("stageTransition.steps.add"),
          <>
            <p className={hint}>
              {!counts
                ? t("stageTransition.m.checking")
                : hasTasks
                  ? t("stageTransition.steps.added", { count: total })
                  : t("stageTransition.steps.none")}
            </p>
            {onAddTask && (
              <button
                type="button"
                onClick={onAddTask}
                className={`mt-auto self-start ${
                  step === 1
                    ? primaryButton
                    : "inline-flex min-h-9 items-center rounded-full bg-white px-4 text-label font-semibold text-foreground hover:bg-slate-100"
                }`}
              >
                {t(hasTasks ? "stageTransition.steps.addMore" : "stageTransition.steps.addButton")}
              </button>
            )}
          </>,
        )}

        {box(
          2,
          t("stageTransition.steps.finish"),
          hasTasks && counts ? (
            <>
              <div className="flex flex-wrap gap-4">
                {meter(t("stageTransition.tasks"), counts.done, counts.total)}
                {counts.subTotal > 0 && meter(t("stageTransition.subtasks"), counts.subDone, counts.subTotal)}
              </div>
              <p className={hint}>
                {finished
                  ? t("stageTransition.m.allDone")
                  : t("stageTransition.m.complete")}
              </p>
              {step === 2 && tasksButton(t("stageTransition.showTasks"), true)}
            </>
          ) : (
            <p className={hint}>{t("stageTransition.steps.finishWait")}</p>
          ),
        )}

        {box(
          3,
          t("stageTransition.steps.complete"),
          <>
            <p className={hint}>
              {plan.next ? t("stageTransition.steps.thenNext", { name: plan.next.name }) : t("stageTransition.steps.thenLast")}
            </p>
            <div className="mt-auto">{action}</div>
          </>,
        )}
      </ol>
      {notice && noticeLine}
    </div>
  );
}
