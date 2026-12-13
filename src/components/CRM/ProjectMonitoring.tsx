import i18n from "i18next";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import type { ReactNode } from "react";

import {
  Clock,
  Layers3,
  Users,
  CalendarDays,
  RefreshCw,
  Loader2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  ListChecks,
  CheckCircle2,
  TrendingUp,
} from "@/components/icons";

import PortalCard from "@/components/portal/PortalCard";

import { StageBadge, stageDate } from "./ProjectExecution";

import { getApiErrorMessage } from "./StageTransition";

import {
  useGetProjectExecutionDetailsQuery,
  useGetStageExecutionDetailsQuery,
  useGetProjectEmployeesExecutionQuery,
} from "@/rtk/CRM/projectApi";

import type {
  ExecutionTime,
  ExecutionTask,
  ExecutionStage,
  ExecutionTaskStatistics,
  ExecutionStatus,
  ExecutionScope,
} from "@/rtk/CRM/projectApi";

// ======================================================
// CONSTANTS
// ======================================================

const tr = (_key: string, en: string, _ar: string) => en;

const button =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-label font-semibold text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

const tableClass = "w-full border-collapse text-start text-label";

const thClass =
  "whitespace-nowrap border-b border-slate-200 bg-slate-50 px-3 py-3 text-start font-semibold text-slate-500";

const tdClass =
  "border-b border-slate-100 px-3 py-3 text-start align-middle text-slate-700";

const queryOptions = {
  refetchOnMountOrArgChange: true,
  refetchOnFocus: true,
  refetchOnReconnect: true,
};

// ======================================================
// FORMAT HELPERS
// ======================================================

const numberText = (value?: number | null) =>
  typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString(i18n.language, {
        maximumFractionDigits: 2,
      })
    : "—";

const days = (value?: number | null) =>
  typeof value === "number" && Number.isFinite(value)
    ? i18n.t("monitoring.daysShort", { n: numberText(value) })
    : "—";

const percent = (value?: number | null) =>
  typeof value === "number" && Number.isFinite(value)
    ? `${numberText(value)}%`
    : "—";

const date = (value?: string | null) => stageDate(value, i18n.language);

const timestamp = (value?: string | null) => {
  if (!value) return "—";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }

  return parsed.toLocaleString(i18n.language, {
    timeZone: "UTC",
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const sourceLabel = (source?: string) => {
  switch (source) {
    case "stored":
      return i18n.t("monitoring.stored");
    case "activity_log":
      return i18n.t("monitoring.activityLog");
    case "estimated":
      return i18n.t("monitoring.estimated");
    default:
      return i18n.t("monitoring.unavailable");
  }
};

// ======================================================
// EXECUTION STATUS
// ======================================================

const TIME_STATUS: Record<
  ExecutionStatus,
  {
    label: string;
    classes: string;
  }
> = {
  within_deadline: {
    label: "monitoring.withinDeadline",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },

  due_today: {
    label: "monitoring.dueToday",
    classes: "border-amber-200 bg-amber-50 text-amber-700",
  },

  overdue: {
    label: "monitoring.overdue",
    classes: "border-rose-200 bg-rose-50 text-rose-700",
  },

  completed_on_time: {
    label: "monitoring.completedOnTime",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },

  completed_late: {
    label: "monitoring.completedLate",
    classes: "border-amber-200 bg-amber-50 text-amber-700",
  },

  completed_unknown: {
    label: "monitoring.completionDateUnknown",
    classes: "border-slate-200 bg-slate-50 text-slate-600",
  },

  unscheduled: {
    label: "monitoring.unscheduled",
    classes: "border-slate-200 bg-slate-50 text-slate-600",
  },

  unknown: {
    label: "monitoring.unknown",
    classes: "border-slate-200 bg-slate-50 text-slate-600",
  },

  excluded: {
    label: "monitoring.excluded",
    classes: "border-slate-200 bg-slate-50 text-slate-500",
  },
};

// ======================================================
// SHARED UI
// ======================================================

function TimeBadge({ status }: { status: ExecutionStatus }) {
  const { t } = useTranslation();
  const config = TIME_STATUS[status] || TIME_STATUS.unknown;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-caption font-medium leading-5 ${config.classes}`}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />

      {t(config.label)}
    </span>
  );
}

function Heading({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <h3 className="flex min-w-0 items-center gap-2 text-body font-semibold text-slate-800">
      <span className="shrink-0 text-blue-600">{icon}</span>

      {children}
    </h3>
  );
}

function Metric({
  label,
  value,
  danger = false,
}: {
  label: string;
  value: ReactNode;
  danger?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-3">
      <div className="text-caption leading-5 text-slate-500">{label}</div>

      <div
        className={`mt-1 break-words text-section font-semibold tabular-nums ${
          danger ? "text-rose-600" : "text-slate-800"
        }`}
      >
        {value ?? "—"}
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-3 border-b border-slate-100 py-2 last:border-b-0">
      <dt className="text-label text-slate-500">{label}</dt>

      <dd className="min-w-0 break-words text-end text-label font-medium text-slate-800">
        {value ?? "—"}
      </dd>
    </div>
  );
}

function LoadingState() {
  const { t } = useTranslation();
  return (
    <PortalCard>
      <div className="flex min-h-32 items-center justify-center gap-2 p-4 text-label text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
        {t("monitoring.loadingMonitoringData")}
      </div>
    </PortalCard>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex min-h-24 items-center justify-center rounded-lg border border-dashed border-slate-200 p-4 text-center text-label text-slate-500">
      {message}
    </div>
  );
}

function ErrorState({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useTranslation();
  return (
    <PortalCard>
      <div className="flex flex-wrap items-center gap-3 p-4">
        <AlertCircle className="h-5 w-5 shrink-0 text-rose-500" />

        <div className="min-w-0 flex-1">
          <div className="text-label font-semibold text-slate-800">
            {t("monitoring.unableToLoadMonitoring")}
          </div>

          <p className="mt-1 break-words text-label text-slate-500">
            {getApiErrorMessage(error)}
          </p>
        </div>

        <button type="button" className={button} onClick={retry}>
          <RefreshCw className="h-3.5 w-3.5" />
          {t("monitoring.retry")}
        </button>
      </div>
    </PortalCard>
  );
}

// ======================================================
// DATA SCOPE
// ======================================================

function ScopeInfo({ scope }: { scope: ExecutionScope }) {
  const { t } = useTranslation();
  if (scope.taskDataScope === "all_stage_lists") {
    return null;
  }

  return (
    <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-label leading-5 text-slate-600">
      <Layers3 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />

      <span>
        {t("monitoring.scope", { visible: scope.visibleStagesCount, total: scope.totalStagesCount })}
      </span>
    </div>
  );
}

// ======================================================
// PAGINATION
// ======================================================

function Pagination({
  page,
  totalPages,
  totalItems,
  disabled,
  onChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  disabled?: boolean;
  onChange: (page: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
      <span className="text-label text-slate-500">{t("monitoring.results", { count: totalItems })}</span>

      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={t("monitoring.previousPage")}
            className={button}
            disabled={disabled || page <= 1}
            onClick={() => onChange(page - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <span className="text-label tabular-nums text-slate-600">
            {page} / {totalPages}
          </span>

          <button
            type="button"
            aria-label={t("monitoring.nextPage")}
            className={button}
            disabled={disabled || page >= totalPages}
            onClick={() => onChange(page + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

// ======================================================
// TIME DETAILS
// ======================================================

function TimeDetails({ time }: { time: ExecutionTime }) {
  const { t } = useTranslation();
  return (
    <div className="grid min-w-0 gap-x-6 md:grid-cols-2">
      <dl>
        <Field label={t("monitoring.plannedStart")} value={date(time.plannedStartDate)} />

        <Field label={t("monitoring.actualStart")} value={date(time.actualStartDate)} />

        <Field
          label={t("monitoring.startSource")}
          value={sourceLabel(time.dateSources.actualStartDate)}
        />

        <Field label={t("monitoring.deadline")} value={date(time.effectiveDueDate)} />

        <Field
          label={t("monitoring.deadlineSource")}
          value={sourceLabel(time.dateSources.effectiveDueDate)}
        />

        <Field label={t("monitoring.completedAt")} value={date(time.completedAt)} />

        <Field
          label={t("monitoring.completionSource")}
          value={sourceLabel(time.dateSources.completedAt)}
        />
      </dl>

      <dl>
        <Field
          label={t("monitoring.plannedDuration")}
          value={days(time.plannedDurationDays)}
        />

        <Field label={t("monitoring.actualDuration")} value={days(time.actualDurationDays)} />

        <Field
          label={t("monitoring.executionElapsed")}
          value={days(time.elapsedDurationDays)}
        />

        <Field
          label={t("monitoring.scheduleElapsed")}
          value={days(time.scheduleElapsedDays)}
        />

        <Field label={t("monitoring.remaining")} value={days(time.remainingDays)} />

        <Field label={t("monitoring.startDelay")} value={days(time.startDelayDays)} />

        <Field
          label={t("monitoring.overdue")}
          value={
            <span
              className={(time.overdueDays ?? 0) > 0 ? "text-rose-600" : ""}
            >
              {days(time.overdueDays)}
            </span>
          }
        />
      </dl>
    </div>
  );
}

// ======================================================
// TASK STATISTICS
// ======================================================

function TaskStatistics({
  title,
  stats,
}: {
  title: string;
  stats: ExecutionTaskStatistics | null;
}) {
  const { t } = useTranslation();
  return (
    <div className="min-w-0 space-y-3 rounded-lg border border-slate-200 p-3">
      <Heading icon={<ListChecks className="h-4 w-4" />}>{title}</Heading>

      {!stats ? (
        <EmptyState message={t("monitoring.statisticsUnavailable")} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
            <Metric label={t("monitoring.total")} value={stats.totalCount} />

            <Metric label={t("monitoring.completed")} value={stats.completedCount} />

            <Metric label={t("monitoring.remaining")} value={stats.remainingCount} />

            <Metric
              label={t("monitoring.overdue")}
              value={stats.overdueCount}
              danger={stats.overdueCount > 0}
            />

            <Metric
              label={t("monitoring.completedOnTime")}
              value={stats.completedOnTimeCount}
            />

            <Metric
              label={t("monitoring.completedLate")}
              value={stats.completedLateCount}
              danger={stats.completedLateCount > 0}
            />
          </div>

          <dl>
            <Field
              label={t("monitoring.unknownCompletionTiming")}
              value={stats.completedUnknownCount}
            />

            <Field
              label={t("monitoring.onTimeCompletion")}
              value={percent(stats.onTimeCompletionRate)}
            />

            <Field
              label={t("monitoring.averageActualDuration")}
              value={days(stats.averageActualDurationDays)}
            />

            <Field label={t("monitoring.averageDelay")} value={days(stats.averageDelayDays)} />

            <Field label={t("monitoring.archived")} value={stats.archivedCount} />

            <Field label={t("monitoring.cancelled")} value={stats.cancelledCount} />

            <Field label={t("monitoring.excluded")} value={stats.excludedCount} />
          </dl>
        </>
      )}
    </div>
  );
}

// ======================================================
// TASK HISTORY
// ======================================================

function TaskHistory({ task }: { task: ExecutionTask }) {
  const { t } = useTranslation();
  const { history } = task;

  return (
    <div className="space-y-3 border-t border-slate-100 pt-3">
      <Heading icon={<Clock className="h-4 w-4" />}>Status history</Heading>

      <dl>
        <Field
          label={t("monitoring.firstRecordedStart")}
          value={timestamp(history.firstStartedAt)}
        />

        <Field
          label={t("monitoring.firstRecordedCompletion")}
          value={timestamp(history.firstCompletedAt)}
        />

        <Field
          label={t("monitoring.lastRecordedCompletion")}
          value={timestamp(history.lastCompletedAt)}
        />

        <Field
          label={t("monitoring.recordedReopenings")}
          value={history.recordedEventsCount ? history.reopenedCount : "—"}
        />
      </dl>

      {!history.events.length ? (
        <EmptyState message={t("monitoring.noRecordedStatusChanges")} />
      ) : (
        <div className="space-y-2 border-s border-slate-200 ps-4">
          {history.events.map((event, index) => (
            <div
              key={`${event.timestamp}-${index}`}
              className="relative min-w-0"
            >
              <span className="absolute -start-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-500" />

              <div className="text-label font-medium capitalize text-slate-700">
                {event.status.replace(/_/g, " ")}
              </div>

              <div className="text-caption text-slate-400">
                {timestamp(event.timestamp)} UTC
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ======================================================
// TASK EXECUTION ROW
// ======================================================

function TaskRow({
  task,
  isSubTask = false,
}: {
  task: ExecutionTask;
  isSubTask?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <details
      className={`group min-w-0 rounded-lg border ${
        isSubTask
          ? "border-slate-100 bg-slate-50/60"
          : "border-slate-200 bg-white"
      }`}
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-90" />

        <div className="min-w-0 flex-[1_1_170px]">
          <div className="break-words text-label font-semibold text-slate-800">
            {task.title}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-2 text-caption capitalize text-slate-500">
            <span>{isSubTask ? t("monitoring.subtask") : t("monitoring.task")}</span>

            <span>·</span>

            <span>{task.status.replace(/_/g, " ")}</span>

            {task.isArchived && <span>· Archived</span>}
          </div>
        </div>

        <div className="grid min-w-0 flex-[1_1_230px] grid-cols-3 gap-3">
          <div>
            <div className="text-caption text-slate-400">Planned</div>

            <div className="mt-1 text-label font-semibold tabular-nums text-slate-700">
              {days(task.time.plannedDurationDays)}
            </div>
          </div>

          <div>
            <div className="text-caption text-slate-400">{t("monitoring.elapsed")}</div>

            <div className="mt-1 text-label font-semibold tabular-nums text-slate-700">
              {days(task.time.elapsedDurationDays)}
            </div>
          </div>

          <div>
            <div className="text-caption text-slate-400">{t("monitoring.overdue")}</div>

            <div
              className={`mt-1 text-label font-semibold tabular-nums ${
                (task.time.overdueDays ?? 0) > 0
                  ? "text-rose-600"
                  : "text-slate-700"
              }`}
            >
              {days(task.time.overdueDays)}
            </div>
          </div>
        </div>

        <TimeBadge status={task.time.executionStatus} />
      </summary>

      <div className="space-y-4 border-t border-slate-100 p-3">
        <TimeDetails time={task.time} />

        <div className="space-y-2">
          <Heading icon={<Users className="h-4 w-4" />}>
            {t("monitoring.currentAssignees")}
          </Heading>

          {!task.assignedEmployees.length ? (
            <span className="text-label text-slate-500">
              {t("monitoring.noAvailableAssigneeRecords")}
            </span>
          ) : (
            <div className="flex flex-wrap gap-2">
              {task.assignedEmployees.map((employee) => (
                <span
                  key={employee._id}
                  className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2 py-1 text-label text-slate-700"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 text-caption font-semibold text-blue-600">
                    {employee.fullName?.slice(0, 1).toUpperCase() || "?"}
                  </span>

                  {employee.fullName || employee.email || t("monitoring.unknownEmployee")}
                </span>
              ))}
            </div>
          )}
        </div>

        <TaskHistory task={task} />

        {Boolean(task.subTasks?.length) && (
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <Heading icon={<ListChecks className="h-4 w-4" />}>
              Subtasks ({task.subTasks?.length})
            </Heading>

            {task.subTasks?.map((subTask) => (
              <TaskRow key={subTask._id} task={subTask} isSubTask />
            ))}
          </div>
        )}
      </div>
    </details>
  );
}

// ======================================================
// STAGE MONITORING DETAILS
// ======================================================

function StageMonitoring({
  projectId,
  stageId,
}: {
  projectId: string;
  stageId: string;
}) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);

  const query = useGetStageExecutionDetailsQuery(
    {
      projectId,
      stageId,
      page,
      limit: 20,
    },
    queryOptions,
  );

  const data = query.currentData?.data;

  if (query.isError) {
    return (
      <ErrorState error={query.error} retry={() => void query.refetch()} />
    );
  }

  if (!data) {
    return <LoadingState />;
  }

  const { stage, tasks } = data;

  return (
    <PortalCard>
      <div className="min-w-0 space-y-4 p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Heading icon={<Layers3 className="h-4 w-4" />}>{stage.name}</Heading>

          <div className="flex flex-wrap items-center gap-2">
            <StageBadge status={stage.status} tr={tr} />

            <TimeBadge status={stage.time.executionStatus} />

            <button
              type="button"
              className={button}
              disabled={query.isFetching}
              onClick={() => void query.refetch()}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  query.isFetching ? "animate-spin" : ""
                }`}
              />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <Metric
            label={t("monitoring.expectedDuration")}
            value={days(stage.time.expectedDurationDays)}
          />

          <Metric
            label={t("monitoring.maximumDuration")}
            value={days(stage.time.maxDurationDays)}
          />

          <Metric
            label={t("monitoring.transitionGap")}
            value={days(stage.transitionGapDays)}
          />

          <Metric label={t("monitoring.employees")} value={numberText(stage.employeesCount)} />
        </div>

        <TimeDetails time={stage.time} />

        <dl>
          <Field
            label={t("monitoring.expectedDurationExceeded")}
            value={
              stage.time.expectedDurationExceeded === null
                ? "—"
                : stage.time.expectedDurationExceeded
                  ? t("monitoring.yes")
                  : t("monitoring.no")
            }
          />

          <Field
            label={t("monitoring.maximumDurationExceeded")}
            value={
              stage.time.maxDurationExceeded === null
                ? "—"
                : stage.time.maxDurationExceeded
                  ? t("monitoring.yes")
                  : t("monitoring.no")
            }
          />
        </dl>

        <div className="grid min-w-0 gap-3 xl:grid-cols-2">
          <TaskStatistics title={t("monitoring.tasks")} stats={stage.taskStatistics} />

          <TaskStatistics title={t("monitoring.subtasks")} stats={stage.subTaskStatistics} />
        </div>

        <Heading icon={<ListChecks className="h-4 w-4" />}>
          {t("monitoring.taskExecutionDetails")}
        </Heading>

        {!tasks.data.length ? (
          <EmptyState message={t("monitoring.noTasksAvailableOn")} />
        ) : (
          <div className="space-y-2">
            {tasks.data.map((task) => (
              <TaskRow key={task._id} task={task} />
            ))}
          </div>
        )}

        <Pagination
          page={page}
          totalPages={tasks.totalPages}
          totalItems={tasks.totalItems}
          disabled={query.isFetching}
          onChange={setPage}
        />
      </div>
    </PortalCard>
  );
}

// ======================================================
// EMPLOYEES MONITORING
// ======================================================

function EmployeesMonitoring({ projectId }: { projectId: string }) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);

  const query = useGetProjectEmployeesExecutionQuery(
    {
      projectId,
      page,
      limit: 20,
    },
    queryOptions,
  );

  const data = query.currentData?.data;

  if (query.isError) {
    return (
      <ErrorState error={query.error} retry={() => void query.refetch()} />
    );
  }

  if (!data) {
    return <LoadingState />;
  }

  return (
    <PortalCard>
      <div className="min-w-0 space-y-4 p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Heading icon={<Users className="h-4 w-4" />}>
            {t("monitoring.employeesExecution")}
          </Heading>

          <button
            type="button"
            className={button}
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                query.isFetching ? "animate-spin" : ""
              }`}
            />
            {t("monitoring.refresh")}
          </button>
        </div>

        <ScopeInfo scope={data.scope} />

        <p className="text-label leading-5 text-slate-500">
          {t("monitoring.basis")}
        </p>

        {!data.employees.data.length ? (
          <EmptyState message={t("monitoring.noAccessibleEmployeeAssignments")} />
        ) : (
          <div className="space-y-3">
            {data.employees.data.map((item) => (
              <details
                key={item.employee._id}
                className="group min-w-0 rounded-lg border border-slate-200"
              >
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-90" />

                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-body font-semibold text-blue-600">
                    {item.employee.fullName?.slice(0, 1).toUpperCase() || "?"}
                  </span>

                  <div className="min-w-0 flex-[1_1_170px]">
                    <div className="break-words text-label font-semibold text-slate-800">
                      {item.employee.fullName || t("monitoring.unknownEmployee")}
                    </div>

                    <div className="mt-1 text-caption text-slate-500">
                      {item.assignedStagesCount} stages
                    </div>
                  </div>

                  <div className="grid flex-[1_1_200px] grid-cols-2 gap-3">
                    <div>
                      <div className="text-caption text-slate-500">
                        {t("monitoring.assignedTasks")}
                      </div>

                      <div className="text-body font-semibold text-slate-700">
                        {item.tasks.totalCount}
                      </div>
                    </div>

                    <div>
                      <div className="text-caption text-slate-500">
                        {t("monitoring.overdueTasks")}
                      </div>

                      <div
                        className={`text-body font-semibold ${
                          item.tasks.overdueCount > 0
                            ? "text-rose-600"
                            : "text-slate-700"
                        }`}
                      >
                        {item.tasks.overdueCount}
                      </div>
                    </div>
                  </div>
                </summary>

                <div className="space-y-3 border-t border-slate-100 p-3">
                  <div className="grid min-w-0 gap-3 xl:grid-cols-2">
                    <TaskStatistics title={t("monitoring.assignedTasks")} stats={item.tasks} />

                    <TaskStatistics
                      title={t("monitoring.assignedSubtasks")}
                      stats={item.subTasks}
                    />
                  </div>

                  <Heading icon={<Layers3 className="h-4 w-4" />}>
                    {t("monitoring.assignedStages")}
                  </Heading>

                  <div className="flex flex-wrap gap-2">
                    {item.stages.map((stage) => (
                      <span
                        key={stage._id}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-label text-slate-600"
                      >
                        {stage.name || t("monitoring.unnamedStage")}
                      </span>
                    ))}
                  </div>
                </div>
              </details>
            ))}
          </div>
        )}

        <Pagination
          page={page}
          totalPages={data.employees.totalPages}
          totalItems={data.employees.totalItems}
          disabled={query.isFetching}
          onChange={setPage}
        />
      </div>
    </PortalCard>
  );
}

// ======================================================
// STAGES OVERVIEW TABLE
// ======================================================

function StagesTable({
  stages,
  selectedId,
  onSelect,
}: {
  stages: ExecutionStage[];
  selectedId: string | null;
  onSelect: (stageId: string) => void;
}) {
  const { t } = useTranslation();
  if (!stages.length) {
    return <EmptyState message={t("monitoring.noExecutionStagesAvailable")} />;
  }

  return (
    <div className="min-w-0 overflow-x-auto rounded-lg border border-slate-200">
      <table className={tableClass}>
        <thead>
          <tr>
            {[
              t("monitoring.stage"),
              t("monitoring.status"),
              t("monitoring.expected"),
              t("monitoring.elapsed"),
              t("monitoring.overdue"),
              t("monitoring.gap"),
              t("monitoring.tasks"),
              t("monitoring.employees"),
              "",
            ].map((label, index) => (
              <th key={index} scope="col" className={thClass}>
                {label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {stages.map((stage) => (
            <tr
              key={stage._id}
              className={
                selectedId === stage._id
                  ? "bg-blue-50/60"
                  : "hover:bg-slate-50/70"
              }
            >
              <td className={tdClass}>
                <span className="font-semibold text-slate-800">
                  {String(stage.order).padStart(2, "0")}
                  {" — "}
                  {stage.name}
                </span>

                <div className="mt-1 text-caption text-slate-500">
                  {date(stage.time.effectiveDueDate)}

                  {stage.time.dateSources.effectiveDueDate === "estimated"
                    ? " (" + t("monitoring.estimated") + ")"
                    : ""}
                </div>
              </td>

              <td className={tdClass}>
                <StageBadge status={stage.status} tr={tr} />

                <div className="mt-1">
                  <TimeBadge status={stage.time.executionStatus} />
                </div>
              </td>

              <td className={tdClass}>
                {days(stage.time.expectedDurationDays)}
              </td>

              <td className={tdClass}>
                {days(stage.time.elapsedDurationDays)}
              </td>

              <td className={tdClass}>
                <span
                  className={
                    (stage.time.overdueDays ?? 0) > 0
                      ? "font-semibold text-rose-600"
                      : ""
                  }
                >
                  {days(stage.time.overdueDays)}
                </span>
              </td>

              <td className={tdClass}>{days(stage.transitionGapDays)}</td>

              <td className={tdClass}>
                {stage.taskStatistics
                  ? `${stage.taskStatistics.completedCount}/${stage.taskStatistics.eligibleCount}`
                  : "—"}
              </td>

              <td className={tdClass}>{numberText(stage.employeesCount)}</td>

              <td className={tdClass}>
                <button
                  type="button"
                  disabled={!stage.taskAccess}
                  className={button}
                  onClick={() => onSelect(stage._id)}
                >
                  {t("monitoring.view")}
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ======================================================
// MAIN PROJECT MONITORING
// ======================================================

export default function ProjectMonitoring({
  projectId,
}: {
  projectId: string;
}) {
  const { t } = useTranslation();
  const [section, setSection] = useState<"stages" | "employees">("stages");

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [refreshVersion, setRefreshVersion] = useState(0);

  const query = useGetProjectExecutionDetailsQuery(projectId, queryOptions);

  const data = query.currentData?.data;

  const refresh = async () => {
    const result = await query.refetch();

    if (!result.error) {
      setRefreshVersion((value) => value + 1);
    }
  };

  if (query.isError) {
    return (
      <ErrorState error={query.error} retry={() => void query.refetch()} />
    );
  }

  if (!data) {
    return <LoadingState />;
  }

  const { project, summary, stages, scope } = data;

  const time = project.time;

  const selected = stages.find(
    (stage) => stage._id === selectedId && stage.taskAccess,
  );

  return (
    <div className="min-w-0 space-y-4">
      {/* =================================================
          PROJECT TIME SUMMARY
      ================================================= */}

      <PortalCard>
        <div className="min-w-0 space-y-4 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <Heading icon={<Clock className="h-4 w-4" />}>
                {t("monitoring.projectExecutionMonitoring")}
              </Heading>

              <p className="text-caption text-slate-500">
                {t("monitoring.calculated", { time: timestamp(data.calculatedAt) })}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <TimeBadge status={time.executionStatus} />

              <button
                type="button"
                className={button}
                disabled={query.isFetching}
                onClick={() => void refresh()}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    query.isFetching ? "animate-spin" : ""
                  }`}
                />
                {t("monitoring.refresh")}
              </button>
            </div>
          </div>

          <ScopeInfo scope={scope} />

          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
            <Metric
              label={t("monitoring.plannedDuration")}
              value={days(time.plannedDurationDays)}
            />

            <Metric
              label={t("monitoring.scheduleElapsed")}
              value={days(time.scheduleElapsedDays)}
            />

            <Metric label={t("monitoring.remaining")} value={days(time.remainingDays)} />

            <Metric
              label={t("monitoring.overdue")}
              value={days(time.overdueDays)}
              danger={(time.overdueDays ?? 0) > 0}
            />

            <Metric
              label={t("monitoring.completedStages")}
              value={`${summary.stages.completedCount}/${summary.stages.eligibleCount}`}
            />

            <Metric
              label={t("monitoring.assignedEmployees")}
              value={numberText(summary.employeesCount)}
            />
          </div>

          {/* =============================================
              PROGRESS VS TIME CONSUMPTION
          ============================================= */}

          <div className="space-y-4 rounded-lg border border-slate-200 p-3">
            <Heading icon={<TrendingUp className="h-4 w-4" />}>
              {t("monitoring.progressAndTimeConsumption")}
            </Heading>

            {[
              {
                label: t("monitoring.projectProgress"),
                value: project.progress,
                color: "bg-blue-600",
              },
              {
                label: t("monitoring.timeConsumption"),
                value: time.timeConsumptionPercentage,
                color: "bg-slate-500",
              },
            ].map((item) => (
              <div key={item.label} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label text-slate-500">{item.label}</span>

                  <span className="text-label font-semibold tabular-nums text-slate-800">
                    {percent(item.value)}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  {item.value !== null && (
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{
                        width: `${Math.min(100, Math.max(0, item.value))}%`,
                      }}
                    />
                  )}
                </div>
              </div>
            ))}

            <Field
              label={t("monitoring.scheduleVariance")}
              value={
                project.scheduleVariance === null
                  ? "—"
                  : `${numberText(project.scheduleVariance)} ${i18n.t("monitoring.pp")}`
              }
            />

            <p className="text-caption leading-5 text-slate-400">
              {t("monitoring.calendarNote")}
            </p>
          </div>

          {/* =============================================
              PROJECT DATES
          ============================================= */}

          <details className="group rounded-lg border border-slate-200 p-3">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-label font-semibold text-slate-700 [&::-webkit-details-marker]:hidden">
              <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-90" />
              <CalendarDays className="h-4 w-4 text-blue-600" />
              {t("monitoring.projectTimeDetails")}
            </summary>

            <div className="mt-3 space-y-3">
              <TimeDetails time={time} />

              <dl>
                <Field
                  label={t("monitoring.actualDelivery")}
                  value={date(project.actualDeliveryDate)}
                />

                <Field label={t("monitoring.closedAt")} value={date(project.closedAt)} />
              </dl>
            </div>
          </details>
        </div>
      </PortalCard>

      {/* =================================================
          PROJECT TASK STATISTICS
      ================================================= */}

      <PortalCard>
        <div className="space-y-3 p-3 sm:p-4">
          <Heading icon={<CheckCircle2 className="h-4 w-4" />}>
            {t("monitoring.projectTaskStatistics")}
          </Heading>

          <div className="grid min-w-0 gap-3 xl:grid-cols-2">
            <TaskStatistics title={t("monitoring.tasks")} stats={summary.tasks} />

            <TaskStatistics title={t("monitoring.subtasks")} stats={summary.subTasks} />
          </div>
        </div>
      </PortalCard>

      {/* =================================================
          MONITORING NAVIGATION
      ================================================= */}

      <PortalCard>
        <nav className="flex flex-wrap items-center gap-1.5 p-3">
          {[
            {
              id: "stages" as const,
              icon: Layers3,
              label: t("monitoring.stagesAndTasks"),
            },
            {
              id: "employees" as const,
              icon: Users,
              label: t("monitoring.employees"),
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = section === item.id;

            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSection(item.id)}
                className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-label transition-colors ${
                  active
                    ? "bg-blue-50 font-semibold text-blue-700"
                    : "font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                }`}
              >
                <Icon className="h-4 w-4" />

                {item.label}
              </button>
            );
          })}
        </nav>
      </PortalCard>

      {/* =================================================
          STAGES
      ================================================= */}

      {section === "stages" && (
        <>
          <PortalCard>
            <div className="min-w-0 space-y-3 p-3 sm:p-4">
              <Heading icon={<Layers3 className="h-4 w-4" />}>
                {t("monitoring.stageExecutionMonitoring")}
              </Heading>

              <StagesTable
                stages={stages}
                selectedId={selected?._id || null}
                onSelect={(id) =>
                  setSelectedId((previous) => (previous === id ? null : id))
                }
              />
            </div>
          </PortalCard>

          {selected && (
            <StageMonitoring
              key={`${selected._id}-${refreshVersion}`}
              projectId={projectId}
              stageId={selected._id}
            />
          )}
        </>
      )}

      {/* =================================================
          EMPLOYEES
      ================================================= */}

      {section === "employees" && (
        <EmployeesMonitoring
          key={`${projectId}-${refreshVersion}`}
          projectId={projectId}
        />
      )}
    </div>
  );
}
