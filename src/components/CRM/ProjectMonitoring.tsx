// The team window: who works on the project, how far their tasks are, and what is late.
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { AlertCircle, ChevronLeft, ChevronRight, Loader2 } from "@/components/icons";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import { useGetProjectEmployeesExecutionQuery, type ExecutionTaskStatistics } from "@/rtk/CRM/projectApi";
import { getApiErrorMessage } from "./StageTransition";

const pageButton =
  "inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50";

function Done({ label, stats }: { label: string; stats: ExecutionTaskStatistics }) {
  const total = stats.eligibleCount;
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2 text-caption text-slate-500">
        <span>{label}</span>
        <bdi dir="ltr" className="text-label font-semibold tabular-nums text-foreground">
          {total ? `${stats.completedCount}/${total}` : "—"}
        </bdi>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${total ? (stats.completedCount / total) * 100 : 0}%` }} />
      </div>
    </div>
  );
}

export default function ProjectMonitoring({ projectId }: { projectId: string }) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);

  const query = useGetProjectEmployeesExecutionQuery(
    { projectId, page, limit: 20 },
    { refetchOnMountOrArgChange: true, refetchOnFocus: true, refetchOnReconnect: true },
  );

  const data = query.currentData?.data;

  if (query.isError) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-2 text-label text-rose-600">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span className="min-w-0 flex-1 break-words">{getApiErrorMessage(query.error)}</span>
        <button type="button" className="font-semibold underline" onClick={() => void query.refetch()}>
          {t("monitoring.retry")}
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <p role="status" className="flex items-center justify-center gap-2 py-6 text-label text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        {t("monitoring.loading")}
      </p>
    );
  }

  const people = data.employees.data;

  // Totals are only true when every person is on this page
  const complete = data.employees.totalPages <= 1;
  // A task shared by two people is still one task
  const taskCount = new Set(people.flatMap((item) => item.assignedTaskIds)).size;
  const latePeople = people.filter((item) => item.tasks.overdueCount + item.subTasks.overdueCount > 0).length;

  const tiles = [
    { label: t("monitoring.people"), value: data.employeesCount ?? data.employees.totalItems },
    ...(complete
      ? [
          { label: t("monitoring.assigned"), value: taskCount },
          { label: t("monitoring.latePeople"), value: latePeople, danger: latePeople > 0 },
        ]
      : []),
  ];

  return (
    <div className="space-y-3">
      {data.scope.taskDataScope !== "all_stage_lists" && (
        <p className="rounded-xl bg-slate-50 px-3 py-2 text-label text-slate-600">
          {t("monitoring.scope", { visible: data.scope.visibleStagesCount, total: data.scope.totalStagesCount })}
        </p>
      )}

      {people.length > 0 && (
        <dl className="grid grid-cols-3 gap-2">
          {tiles.map((tile) => (
            <div key={tile.label} className="min-w-0 rounded-2xl bg-slate-50 px-3 py-2">
              <dt className="text-caption text-slate-500">{tile.label}</dt>
              <dd className={`text-section font-semibold tabular-nums ${"danger" in tile && tile.danger ? "text-red-600" : "text-foreground"}`}>
                <bdi>{tile.value}</bdi>
              </dd>
            </div>
          ))}
        </dl>
      )}

      {!people.length ? (
        <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-3 text-center text-label text-slate-400">
          {t("monitoring.empty")}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {people.map((item) => {
            const name = item.employee.fullName || item.employee.email || t("monitoring.unknownEmployee");
            const late = item.tasks.overdueCount + item.subTasks.overdueCount;
            return (
              <li
                key={item.employee._id}
                className="grid min-w-0 items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.6fr)_auto]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <PersonAvatar name={name} image={item.employee.profileImage} className="h-9 w-9 shrink-0 text-caption" />
                  <div className="min-w-0">
                    <p className="truncate text-label font-semibold text-foreground">
                      <bdi>{name}</bdi>
                    </p>
                    <p className="truncate text-caption text-slate-500">
                      {item.stages.map((stage) => stage.name || t("monitoring.unnamedStage")).join(" · ")}
                    </p>
                  </div>
                </div>

                <Done label={t("monitoring.tasks")} stats={item.tasks} />
                <Done label={t("monitoring.subtasks")} stats={item.subTasks} />
                <div className="min-w-0">
                  <p className="text-caption text-slate-500">{t("monitoring.onTime")}</p>
                  <bdi dir="ltr" className="text-label font-semibold tabular-nums text-foreground">
                    {item.tasks.onTimeCompletionRate == null ? "—" : `${Math.round(item.tasks.onTimeCompletionRate)}%`}
                  </bdi>
                </div>

                <span
                  className={`justify-self-start rounded-full px-2.5 py-1 text-caption font-semibold sm:min-w-[84px] sm:text-center ${
                    late ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {late ? t("monitoring.late", { n: late }) : t("monitoring.onTrack")}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {Boolean(data.noTimeTasks?.length) && (
        <section className="rounded-2xl bg-amber-50/70 px-3 py-2">
          <h4 className="text-label font-semibold text-foreground">
            {t("monitoring.noTime")} <bdi className="tabular-nums text-slate-500">({data.noTimeTasks!.length})</bdi>
          </h4>
          <p className="text-caption text-slate-500">{t("monitoring.noTimeHint")}</p>
          <ul className="mt-1 max-h-56 divide-y divide-amber-100 overflow-y-auto">
            {data.noTimeTasks!.map((task) => (
              <li key={task._id} className="py-2">
                <p className="break-words text-label font-semibold text-foreground">
                  <bdi>{task.title}</bdi>
                </p>
                <p className="break-words text-label text-slate-700" dir="auto">{task.reason}</p>
                <p className="text-caption text-slate-500">
                  {[task.people.join(", "), task.stageName].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.employees.totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <button type="button" aria-label={t("monitoring.previousPage")} className={pageButton} disabled={query.isFetching || page <= 1} onClick={() => setPage(page - 1)}>
            <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
          </button>
          <span className="text-label tabular-nums text-slate-600" dir="ltr">
            {page} / {data.employees.totalPages}
          </span>
          <button type="button" aria-label={t("monitoring.nextPage")} className={pageButton} disabled={query.isFetching || page >= data.employees.totalPages} onClick={() => setPage(page + 1)}>
            <ChevronRight className="h-4 w-4 rtl:rotate-180" />
          </button>
        </div>
      )}
    </div>
  );
}
