import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  FolderKanban,
  CalendarDays,
  User,
  TrendingUp,
  ArrowRight,
  CircleDot,
  Layers3,
  Clock,
} from "@/components/icons";

import {
  projectStages,
  stageDate,
  overdueDate,
  relationName,
  projectStatusLabel,
  stageStyles,
} from "@/components/CRM/ProjectExecution";

import type {
  PortalProject,
  Translate,
} from "@/components/CRM/ProjectExecution";

/* ========================================================================== */
/*                                   TYPES                                    */
/* ========================================================================== */

interface ProjectCardProps {
  project: PortalProject;
}

/* ========================================================================== */
/*                               STATUS STYLES                                */
/* ========================================================================== */

const STATUS_STYLES: Record<
  string,
  {
    bg: string;
    text: string;
    ring: string;
    dot: string;
  }
> = {
  new: {
    bg: "bg-slate-50",
    text: "text-slate-600",
    ring: "ring-slate-200",
    dot: "bg-slate-400",
  },

  planning: {
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    ring: "ring-indigo-100",
    dot: "bg-indigo-500",
  },

  in_progress: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    ring: "ring-blue-100",
    dot: "bg-blue-500",
  },

  waiting_client: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    ring: "ring-amber-100",
    dot: "bg-amber-500",
  },

  waiting_external: {
    bg: "bg-orange-50",
    text: "text-orange-700",
    ring: "ring-orange-100",
    dot: "bg-orange-500",
  },

  final_review: {
    bg: "bg-purple-50",
    text: "text-purple-700",
    ring: "ring-purple-100",
    dot: "bg-purple-500",
  },

  delivered: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    ring: "ring-emerald-100",
    dot: "bg-emerald-500",
  },

  closed: {
    bg: "bg-slate-100",
    text: "text-slate-700",
    ring: "ring-slate-200",
    dot: "bg-slate-500",
  },

  cancelled: {
    bg: "bg-rose-50",
    text: "text-rose-700",
    ring: "ring-rose-100",
    dot: "bg-rose-500",
  },

  unknown: {
    bg: "bg-slate-50",
    text: "text-slate-500",
    ring: "ring-slate-200",
    dot: "bg-slate-300",
  },
};

const ACTIVE_STATUSES = [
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

const getProgress = (value: PortalProject["progress"]): number | null => {
  if (value === null || value === undefined || String(value).trim() === "") {
    return null;
  }

  const progress = Number(value);

  if (!Number.isFinite(progress)) {
    return null;
  }

  return Math.min(100, Math.max(0, progress));
};

/* ========================================================================== */
/*                               PROJECT CARD                                 */
/* ========================================================================== */

const ProjectCard = ({ project }: ProjectCardProps) => {
  const { t, i18n } = useTranslation();

  const locale = i18n.resolvedLanguage || i18n.language || "en";

  const rtl = i18n.dir(locale) === "rtl";

  const isArabic = /^ar(?:-|$)/i.test(locale);

  const tr: Translate = (key, en, ar) =>
    t(key, {
      defaultValue: isArabic ? ar : en,
    });

  /* ------------------------------------------------------------------------ */
  /*                              PROJECT DATA                                */
  /* ------------------------------------------------------------------------ */

  const progress = getProgress(project.progress);

  const statusStyle =
    STATUS_STYLES[project.status || "unknown"] || STATUS_STYLES.unknown;

  const manager = relationName(project.managerId);

  const isCancelled = project.status === "cancelled";

  const isCompleted = ["delivered", "closed"].includes(project.status || "");

  const overdue =
    ACTIVE_STATUSES.includes(project.status || "") &&
    overdueDate(project.dueDate);

  /* ------------------------------------------------------------------------ */
  /*                           PROJECT STAGES                                 */
  /* ------------------------------------------------------------------------ */

  const stages = projectStages(project);

  const completedStages =
    stages?.filter((stage) => stage.status === "completed").length ?? 0;

  const activeStages =
    stages?.filter((stage) => stage.status === "in_progress") || [];

  const currentStage = activeStages[0];

  /* ------------------------------------------------------------------------ */
  /*                            PROGRESS COLOR                                */
  /* ------------------------------------------------------------------------ */

  const progressColor = isCancelled
    ? "bg-slate-400"
    : isCompleted
      ? "bg-emerald-500"
      : "bg-blue-600";

  /* ======================================================================== */
  /*                                  RENDER                                  */
  /* ======================================================================== */

  return (
    <Link
      to={`/projects/${project._id}`}
      dir={rtl ? "rtl" : "ltr"}
      className="group relative flex h-full min-w-0 flex-col rounded-xl border border-slate-200 bg-white transition-colors duration-200 hover:border-blue-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2"
    >
      {/* ================================================================ */}
      {/* CARD CONTENT                                                     */}
      {/* ================================================================ */}

      <div className="flex min-w-0 flex-1 flex-col gap-3.5 p-3.5 sm:p-4">
        {/* ============================================================ */}
        {/* HEADER                                                       */}
        {/* ============================================================ */}

        <div className="flex min-w-0 items-start gap-2.5">
          {/* Project Icon */}

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-100">
            <FolderKanban className="h-5 w-5" strokeWidth={1.8} />
          </div>

          {/* Project Identity */}

          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              {/* Project Number */}

              <span
                dir="ltr"
                className="text-[10px] font-medium tracking-wide text-slate-400"
              >
                {project.number || "—"}
              </span>

              {/* Project Status */}

              <span
                className={`inline-flex max-w-full items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-medium leading-5 ring-1 ring-inset ${statusStyle.bg} ${statusStyle.text} ${statusStyle.ring}`}
              >
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusStyle.dot}`}
                />

                <span>{projectStatusLabel(project.status, tr)}</span>
              </span>
            </div>

            {/* Project Title */}

            <h3
              dir="auto"
              title={project.title}
              className="break-words text-start text-sm font-semibold leading-5 text-slate-900 transition-colors [overflow-wrap:anywhere] group-hover:text-blue-700 sm:text-[15px]"
            >
              {project.title || "—"}
            </h3>
          </div>
        </div>

        {/* ============================================================ */}
        {/* DESCRIPTION                                                  */}
        {/* ============================================================ */}

        {project.description && (
          <p
            dir="auto"
            title={project.description}
            className="line-clamp-2 break-words text-start text-xs leading-5 text-slate-500 [overflow-wrap:anywhere]"
          >
            {project.description}
          </p>
        )}

        {/* ============================================================ */}
        {/* PROJECT INFORMATION                                          */}
        {/* ============================================================ */}

        <div className="grid min-w-0 grid-cols-2 gap-2.5 border-t border-slate-100 pt-3">
          {/* Project Manager */}

          <div className="flex min-w-0 items-start gap-2">
            <User className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-medium leading-4 text-slate-500">
                {tr("projects.manager", "Project manager", "مدير المشروع")}
              </p>

              <p
                dir="auto"
                title={manager}
                className="mt-0.5 break-words text-start text-xs font-medium leading-5 text-slate-700"
              >
                {manager || "—"}
              </p>
            </div>
          </div>

          {/* Project Deadline */}

          <div className="flex min-w-0 items-start gap-2">
            <CalendarDays
              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                overdue ? "text-rose-500" : "text-slate-400"
              }`}
            />

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-medium leading-4 text-slate-500">
                {tr("projects.fields.deadline", "Deadline", "موعد التسليم")}
              </p>

              <p
                className={`mt-0.5 break-words text-xs font-medium leading-5 ${
                  overdue ? "text-rose-600" : "text-slate-700"
                }`}
              >
                {stageDate(project.dueDate, locale)}
              </p>

              {overdue && (
                <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-rose-600">
                  <Clock className="h-3 w-3 shrink-0" />

                  {tr("projects.stats.overdue", "Overdue", "متأخر")}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* PROGRESS AND EXECUTION STAGES                                */}
        {/* ============================================================ */}

        <div className="mt-auto min-w-0 space-y-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          {/* Project Progress */}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <TrendingUp className="h-3.5 w-3.5 shrink-0" />

                {tr("projects.progress", "Project progress", "إنجاز المشروع")}
              </span>

              <span
                dir="ltr"
                className={`shrink-0 text-sm font-bold tabular-nums ${
                  isCancelled
                    ? "text-slate-500"
                    : isCompleted
                      ? "text-emerald-600"
                      : "text-blue-700"
                }`}
              >
                {progress === null ? "—" : `${progress}%`}
              </span>
            </div>

            {/* Progress Bar */}

            <div
              role={progress === null ? undefined : "progressbar"}
              aria-label={tr(
                "projects.progress",
                "Project progress",
                "إنجاز المشروع",
              )}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress ?? undefined}
              className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80"
            >
              <div
                className={`h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none ${progressColor}`}
                style={{
                  width: `${progress ?? 0}%`,
                }}
              />
            </div>
          </div>

          {/* Actual Execution Stages */}

          {stages && stages.length > 0 && (
            <div className="space-y-2 border-t border-slate-200/60 pt-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <Layers3 className="h-3.5 w-3.5 shrink-0" />

                  {tr(
                    "projects.executionStages",
                    "Execution stages",
                    "مراحل التنفيذ",
                  )}
                </span>

                <span className="text-[11px] font-medium text-slate-600">
                  <bdi
                    dir="ltr"
                    className="font-semibold tabular-nums text-slate-800"
                  >
                    {completedStages}/{stages.length}
                  </bdi>{" "}
                  {tr("projects.stages.completed", "Completed", "مكتملة")}
                </span>
              </div>

              {/* Stage Progress Segments */}

              <div className="flex h-1.5 min-w-0 items-center gap-0.5 overflow-hidden">
                {stages.map((stage) => (
                  <span
                    key={stage._id}
                    title={`${stage.name} — ${
                      stageStyles[stage.status]
                        ? tr(
                            `projects.stageStatus.${stage.status}`,
                            stageStyles[stage.status].en,
                            stageStyles[stage.status].ar,
                          )
                        : stage.status
                    }`}
                    className={`h-full min-w-0 flex-1 rounded-sm ${
                      stage.status === "not_started"
                        ? "bg-slate-200"
                        : stageStyles[stage.status]?.dot || "bg-slate-200"
                    }`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ============================================================ */}
        {/* ACTIVE STAGE                                                 */}
        {/* ============================================================ */}

        {currentStage && !isCancelled && !isCompleted && (
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <CircleDot className="h-4 w-4" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-medium text-slate-500">
                {tr(
                  "projects.currentStage",
                  "Current stage",
                  "المرحلة الحالية",
                )}
              </p>

              <p
                dir="auto"
                title={currentStage.name}
                className="mt-0.5 break-words text-start text-xs font-semibold leading-5 text-slate-700"
              >
                {currentStage.name}
              </p>
            </div>

            {/* Multiple Active Stages */}

            {activeStages.length > 1 && (
              <span
                title={activeStages
                  .slice(1)
                  .map((stage) => stage.name)
                  .join("، ")}
                className="shrink-0 rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-600"
              >
                +{activeStages.length - 1}
              </span>
            )}
          </div>
        )}
      </div>

      {/* ================================================================ */}
      {/* FOOTER                                                           */}
      {/* ================================================================ */}

      <div className="flex min-h-11 items-center justify-between gap-2 rounded-b-xl border-t border-slate-100 bg-slate-50/40 px-3.5 py-2.5 transition-colors group-hover:bg-blue-50/60 sm:px-4">
        <span className="text-xs font-semibold text-blue-600">
          {tr("projects.openProject", "Open project", "فتح المشروع")}
        </span>

        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-blue-600 transition-colors group-hover:bg-blue-100">
          <ArrowRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.8} />
        </span>
      </div>
    </Link>
  );
};

export default ProjectCard;
