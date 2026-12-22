import {
  Check,
  CheckCircle2,
  Circle,
  CircleDot,
  Clock,
  Layers3,
  Play,
  SkipForward,
  AlertCircle,
} from "@/components/icons";

import type { ReactNode } from "react";

/* ========================================================================== */
/*                                   TYPES                                    */
/* ========================================================================== */

export type Translate = (key: string, en: string, ar: string) => string;

export type Relation =
  | string
  | {
      _id?: string;
      name?: string;
      fullName?: string;
      title?: string;
      number?: string;
      [key: string]: any;
    }
  | null;

export interface ProjectStage {
  _id: string;
  projectId: Relation;

  name: string;
  key: string;
  description?: string;

  order: number;

  status: "not_started" | "in_progress" | "completed" | "skipped";

  // Waiting for the project start date
  autoStart?: boolean;
  startDate?: string | null;
  dueDate?: string | null;
  completedAt?: string | null;

  expectedDuration?: number;
  maxDurationDays?: number;

  externalListId?: Relation;
  pipelineId?: Relation;
  pipelineStageId?: Relation;

  deletedAt?: string | null;
}

export interface PortalProject {
  _id: string;

  title?: string;
  number?: string;
  description?: string;

  status?: string;
  clientStatus?: string;

  progress?: number | string | null;

  startDate?: string | null;
  dueDate?: string | null;

  actualDeliveryDate?: string | null;
  closedAt?: string | null;

  managerId?: Relation;
  ownerId?: Relation;
  contractId?: Relation;
  pipelineId?: Relation;

  externalWorkspaceId?: Relation;
  externalFolderId?: Relation;

  stages?: ProjectStage[];
}

/* ========================================================================== */
/*                                  HELPERS                                   */
/* ========================================================================== */

export const getId = (value: any): string =>
  typeof value === "string" ? value : String(value?._id || value?.id || "");

export const relationName = (value: any): string =>
  value && typeof value === "object"
    ? value.fullName || value.name || value.title || ""
    : "";

/* ========================================================================== */
/*                              PROJECT CLIENT                                */
/* ========================================================================== */

export const projectClient = (project: PortalProject): string => {
  const contract =
    typeof project.contractId === "object" ? project.contractId : null;

  return contract?.secondPartyName || "";
};

/* ========================================================================== */
/*                               PROJECT STAGES                               */
/* ========================================================================== */

export const projectStages = (
  project: PortalProject,
): ProjectStage[] | null => {
  if (!Array.isArray(project.stages)) {
    return null;
  }

  return project.stages
    .filter(
      (stage) =>
        stage && !stage.deletedAt && getId(stage.projectId) === project._id,
    )
    .sort((a, b) => a.order - b.order || a._id.localeCompare(b._id));
};

// The stage the project is on now: the one running, else the next one to start
export const currentStageName = (project: PortalProject): string => {
  const stages = projectStages(project) || [];
  const current =
    stages.find((stage) => stage.status === "in_progress") ||
    stages.find((stage) => stage.status === "not_started");
  return current?.name || "";
};

/* ========================================================================== */
/*                               STAGE STYLES                                 */
/* ========================================================================== */

export const stageStyles = {
  not_started: {
    en: "Not started",
    ar: "لم تبدأ",
    icon: Circle,

    classes: "bg-slate-50 text-slate-600 border-slate-200",

    dot: "bg-slate-400",
  },

  in_progress: {
    en: "In progress",
    ar: "قيد التنفيذ",
    icon: Play,

    classes: "bg-blue-50 text-blue-700 border-blue-200",

    dot: "bg-blue-500",
  },

  completed: {
    en: "Completed",
    ar: "مكتملة",
    icon: CheckCircle2,

    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",

    dot: "bg-emerald-500",
  },

  skipped: {
    en: "Skipped",
    ar: "متخطاة",
    icon: SkipForward,

    classes: "bg-amber-50 text-amber-700 border-amber-200",

    dot: "bg-amber-500",
  },
};

/* ========================================================================== */
/*                                STAGE LABEL                                 */
/* ========================================================================== */

export const stageLabel = (status: string, tr: Translate) => {
  const config = stageStyles[status as keyof typeof stageStyles];

  return config
    ? tr(`projects.stageStatus.${status}`, config.en, config.ar)
    : tr("projects.stageStatus.unknown", "Unknown", "غير محددة");
};

/* ========================================================================== */
/*                               DATE HELPERS                                 */
/* ========================================================================== */

export const stageDate = (date: string | null | undefined, locale: string) => {
  if (!date) return "—";

  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);

  const parsed = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

export const overdueDate = (date?: string | null) => {
  if (!date) return false;

  const today = new Date();

  const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(today.getDate()).padStart(2, "0")}`;

  return /^\d{4}-\d{2}-\d{2}/.test(date) && date.slice(0, 10) < key;
};

export const isStageOverdue = (stage: ProjectStage) =>
  ["not_started", "in_progress"].includes(stage.status) &&
  overdueDate(stage.dueDate);

/* ========================================================================== */
/*                             PROJECT STATUSES                               */
/* ========================================================================== */

export const projectStatusLabels: Record<string, [string, string]> = {
  new: ["New", "جديد"],

  planning: ["Planning", "التخطيط"],

  in_progress: ["In progress", "قيد التنفيذ"],

  waiting_client: ["Waiting client", "بانتظار العميل"],

  waiting_external: ["Waiting external", "بانتظار جهة خارجية"],

  final_review: ["Final review", "المراجعة النهائية"],

  delivered: ["Delivered", "تم التسليم"],

  closed: ["Closed", "مغلق"],

  cancelled: ["Cancelled", "ملغى"],
};

export const projectStatusLabel = (
  status: string | undefined,
  tr: Translate,
) => {
  const label = projectStatusLabels[status || ""] || ["Unknown", "غير محددة"];

  return tr(`projects.status.${status || "unknown"}`, label[0], label[1]);
};

/* ========================================================================== */
/*                                STAGE BADGE                                 */
/* ========================================================================== */

export function StageBadge({ status, tr }: { status: string; tr: Translate }) {
  const config = stageStyles[status as keyof typeof stageStyles];

  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-0.5 text-caption font-medium leading-5 ${
        config?.classes || "border-slate-200 bg-slate-50 text-slate-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
          config?.dot || "bg-slate-400"
        }`}
      />

      {stageLabel(status, tr)}
    </span>
  );
}

/* ========================================================================== */
/*                           STAGE VISUAL CONFIG                              */
/* ========================================================================== */

const getStageVisual = (stage: ProjectStage) => {
  const active = stage.status === "in_progress";

  const done = stage.status === "completed";

  const skipped = stage.status === "skipped";

  const overdue = isStageOverdue(stage);

  return {
    active,
    done,
    skipped,
    overdue,

    Icon: stageStyles[stage.status]?.icon || Circle,

    // Chevron background

    fill: active
      ? "fill-blue-600"
      : done
        ? "fill-emerald-50"
        : skipped
          ? "fill-amber-50"
          : "fill-slate-50",

    // Chevron normal border

    stroke: active
      ? "stroke-blue-600"
      : done
        ? "stroke-emerald-200"
        : skipped
          ? "stroke-amber-200"
          : "stroke-slate-200",

    // Chevron content

    text: active
      ? "text-white"
      : done
        ? "text-emerald-700"
        : skipped
          ? "text-amber-700"
          : "text-slate-600",

    // Icon background

    iconBackground: active
      ? "bg-white/20 text-white"
      : done
        ? "bg-emerald-100 text-emerald-600"
        : skipped
          ? "bg-amber-100 text-amber-600"
          : "bg-slate-200/70 text-slate-500",

    // Timeline node

    node: active
      ? "border-primary bg-primary text-white"
      : done
        ? "border-emerald-500 bg-emerald-500 text-white"
        : skipped
          ? "border-amber-400 bg-amber-50 text-amber-600"
          : "border-slate-300 bg-white text-slate-400",
  };
};

/* ========================================================================== */
/*                          SHARED INTERACTIVE WRAPPER                        */
/* ========================================================================== */

function StageSurface({
  stage,
  selected,
  onSelect,
  className,
  children,
}: {
  stage: ProjectStage;
  selected: boolean;
  onSelect?: (stage: ProjectStage) => void;
  className: string;
  children: ReactNode;
}) {
  if (!onSelect) {
    return <div className={className}>{children}</div>;
  }

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(stage)}
      className={`group cursor-pointer focus-visible:outline-none ${className}`}
    >
      {children}
    </button>
  );
}

/* ========================================================================== */
/*                           CHEVRON SHAPE HELPER                             */
/* ========================================================================== */

const getChevronShape = (index: number, total: number) => {
  if (total === 1) {
    return "M 2 2 H 118 V 74 H 2 Z";
  }

  if (index === 0) {
    return `
      M 2 2
      H 106
      L 118 38
      L 106 74
      H 2
      Z
    `;
  }

  if (index === total - 1) {
    return `
      M 2 2
      H 118
      V 74
      H 2
      L 14 38
      Z
    `;
  }

  return `
    M 2 2
    H 106
    L 118 38
    L 106 74
    H 2
    L 14 38
    Z
  `;
};

/* ========================================================================== */
/*                          TIMELINE STAGE INDICATOR                          */
/* ========================================================================== */

function StageIndicator({
  stage,
  selected = false,
  large = false,
}: {
  stage: ProjectStage;
  selected?: boolean;
  large?: boolean;
}) {
  const visual = getStageVisual(stage);

  return (
    <span
      className={`relative z-10 inline-flex shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-200 ${
        large ? "h-7 w-7" : "h-5 w-5"
      } ${visual.node} ${selected ? "ring-4 ring-blue-100" : ""}`}
    >
      {visual.done ? (
        <Check className="h-3 w-3" strokeWidth={3} />
      ) : visual.active ? (
        <Play className="h-2.5 w-2.5 fill-current" />
      ) : visual.skipped ? (
        <SkipForward className="h-3 w-3" />
      ) : (
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
      )}
    </span>
  );
}

/* ========================================================================== */
/*                             DESKTOP CHEVRON                                */
/* ========================================================================== */

function ChevronStage({
  stage,
  index,
  total,
  selected,
  tr,
  onSelect,
}: {
  stage: ProjectStage;
  index: number;
  total: number;
  selected: boolean;
  tr: Translate;
  onSelect?: (stage: ProjectStage) => void;
}) {
  const visual = getStageVisual(stage);

  const Icon = visual.Icon;

  const shape = getChevronShape(index, total);

  const border = selected
    ? visual.active
      ? "stroke-blue-900"
      : "stroke-blue-500"
    : visual.stroke;

  return (
    <StageSurface
      stage={stage}
      selected={selected}
      onSelect={onSelect}
      className="relative min-w-0 flex-1"
    >
      <div
        className={`relative isolate flex h-full min-h-[78px] min-w-0 items-center justify-center px-4 py-2.5 transition-colors ${visual.text}`}
      >
        {/* Chevron Shape */}

        <svg
          aria-hidden="true"
          viewBox="0 0 120 76"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full rtl:-scale-x-100"
        >
          <path
            d={shape}
            vectorEffect="non-scaling-stroke"
            strokeWidth={selected ? 2 : 1}
            strokeLinejoin="round"
            className={`${visual.fill} ${border} transition-colors duration-200 ${
              onSelect
                ? "group-hover:stroke-blue-400 group-focus-visible:stroke-blue-500"
                : ""
            }`}
          />
        </svg>

        {/* Stage Content */}

        <div className="relative z-10 flex min-w-0 flex-col items-center justify-center text-center">
          {/* Status Icon */}

          <span
            className={`mb-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${visual.iconBackground}`}
          >
            <Icon
              className={`h-3.5 w-3.5 ${visual.active ? "fill-current" : ""}`}
              strokeWidth={2}
            />
          </span>

          {/* Stage Name */}

          <span
            dir="auto"
            title={stage.name}
            className="break-words text-caption font-semibold leading-4 [overflow-wrap:anywhere]"
          >
            {stage.name}
          </span>

          {/* Status */}

          <span className="mt-0.5 text-caption font-medium leading-4 opacity-85">
            {stageLabel(stage.status, tr)}
          </span>

          {/* Overdue Indicator */}

          {visual.overdue && (
            <span
              className={`mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-caption font-medium ${
                visual.active
                  ? "bg-white/15 text-white"
                  : "bg-rose-100 text-rose-700"
              }`}
            >
              <Clock className="h-2.5 w-2.5 shrink-0" />

              {tr("projects.stats.overdue", "Overdue", "متأخرة")}
            </span>
          )}
        </div>
      </div>
    </StageSurface>
  );
}

/* ========================================================================== */
/*                           CONNECTED STAGE TIMELINE                         */
/* ========================================================================== */

function ConnectedStageTimeline({
  stages,
  selectedId,
  tr,
}: {
  stages: ProjectStage[];
  selectedId?: string;
  tr: Translate;
}) {
  return (
    <div className="project-stage-line mt-2.5 hidden min-w-0 gap-0.5">
      {stages.map((stage, index) => {
        const visual = getStageVisual(stage);

        const selected = selectedId === stage._id;

        const previous = stages[index - 1];

        const connected =
          previous?.status === "completed" && (visual.done || visual.active);

        return (
          <div key={stage._id} className="relative min-w-0 flex-1">
            <div className="relative flex h-6 items-center justify-center">
              {/* Connecting line */}

              {index > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute end-1/2 top-1/2 h-0.5 w-[calc(100%+2px)] -translate-y-1/2 ${
                    connected ? "bg-emerald-200" : "bg-slate-200"
                  }`}
                />
              )}

              {/* Stage Node */}

              <StageIndicator stage={stage} selected={selected} />
            </div>

            {/* Selected Stage Label */}

            {selectedId && (
              <div className="mt-1 min-h-[15px] text-center">
                {selected && (
                  <span className="text-caption font-semibold leading-4 text-blue-600">
                    {tr("projects.viewingStage", "Selected", "المحددة")}
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ========================================================================== */
/*                           MOBILE VERTICAL STAGES                           */
/* ========================================================================== */

function VerticalStageFlow({
  stages,
  selectedId,
  onSelect,
  tr,
}: {
  stages: ProjectStage[];
  selectedId?: string;
  onSelect?: (stage: ProjectStage) => void;
  tr: Translate;
}) {
  return (
    <div className="project-stage-vertical min-w-0">
      {stages.map((stage, index) => {
        const visual = getStageVisual(stage);

        const selected = selectedId === stage._id;

        const last = index === stages.length - 1;

        return (
          <div
            key={stage._id}
            className="relative flex min-w-0 items-stretch gap-2.5"
          >
            {/* Timeline Column */}

            <div className="relative flex w-7 shrink-0 justify-center pt-3">
              {!last && (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-0 start-1/2 top-6 w-0.5 -translate-x-1/2 rtl:translate-x-1/2 ${
                    visual.done &&
                    ["completed", "in_progress"].includes(
                      stages[index + 1]?.status,
                    )
                      ? "bg-emerald-200"
                      : "bg-slate-200"
                  }`}
                />
              )}

              <StageIndicator stage={stage} selected={selected} large />
            </div>

            {/* Stage Card */}

            <div className={`min-w-0 flex-1 ${last ? "" : "pb-2"}`}>
              <StageSurface
                stage={stage}
                selected={selected}
                onSelect={onSelect}
                className={`w-full min-w-0 rounded-lg border px-3 py-2.5 text-start transition-colors duration-200 ${
                  selected
                    ? "border-blue-400 bg-blue-50/60"
                    : visual.active
                      ? "border-blue-200 bg-blue-50/30"
                      : visual.done
                        ? "border-emerald-100 bg-emerald-50/30"
                        : visual.skipped
                          ? "border-amber-100 bg-amber-50/30"
                          : "border-slate-200 bg-white"
                } ${
                  onSelect
                    ? "hover:border-blue-300 focus-visible:ring-2 focus-visible:ring-blue-300"
                    : ""
                }`}
              >
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p
                      dir="auto"
                      className={`break-words text-xs font-semibold leading-5 ${
                        selected || visual.active
                          ? "text-blue-700"
                          : "text-slate-800"
                      }`}
                    >
                      {stage.name}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <StageBadge status={stage.status} tr={tr} />

                      {visual.overdue && (
                        <span className="inline-flex items-center gap-1 text-caption font-medium text-rose-600">
                          <Clock className="h-3 w-3" />

                          {tr("projects.stats.overdue", "Overdue", "متأخرة")}
                        </span>
                      )}
                    </div>
                  </div>

                  {selected ? (
                    <CircleDot className="h-4 w-4 shrink-0 text-blue-600" />
                  ) : (
                    <span className="shrink-0 text-caption font-medium tabular-nums text-slate-400">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  )}
                </div>
              </StageSurface>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ========================================================================== */
/*                         COMPACT CHEVRON STAGE FLOW                         */
/* ========================================================================== */

function CompactStageFlow({
  stages,
  tr,
  selectedId,
  onSelect,
}: {
  stages: ProjectStage[];
  tr: Translate;
  selectedId?: string;
  onSelect?: (stage: ProjectStage) => void;
}) {
  const containerName = `project-stage-flow-${stages.length}`;

  // Use the actual container width instead of
  // relying only on the viewport breakpoint.

  const minWidth = Math.max(320, stages.length * 124);

  return (
    <div
      className="project-stage-summary min-w-0"
      style={{
        containerType: "inline-size",
        containerName,
      }}
    >
      <style>{`
        @container ${containerName} (min-width: ${minWidth}px) {
          .project-stage-summary > .project-stage-chevron {
            display: flex;
          }

          .project-stage-summary > .project-stage-line {
            display: flex;
          }

          .project-stage-summary > .project-stage-vertical {
            display: none;
          }
        }
      `}</style>

      {/* Desktop Chevron Flow */}

      <div className="project-stage-chevron hidden min-w-0 items-stretch gap-0.5">
        {stages.map((stage, index) => (
          <ChevronStage
            key={stage._id}
            stage={stage}
            index={index}
            total={stages.length}
            selected={selectedId === stage._id}
            tr={tr}
            onSelect={onSelect}
          />
        ))}
      </div>

      {/* Connected Timeline */}

      <ConnectedStageTimeline stages={stages} selectedId={selectedId} tr={tr} />

      {/* Mobile / Narrow Containers */}

      <VerticalStageFlow
        stages={stages}
        selectedId={selectedId}
        onSelect={onSelect}
        tr={tr}
      />
    </div>
  );
}

/* ========================================================================== */
/*                            DETAILED STAGE CARDS                            */
/* ========================================================================== */

function DetailedStageFlow({
  stages,
  selectedId,
  onSelect,
  locale,
  tr,
}: {
  stages: ProjectStage[];
  selectedId?: string;
  onSelect?: (stage: ProjectStage) => void;
  locale: string;
  tr: Translate;
}) {
  return (
    <div className="min-w-0 space-y-3">
      {/* Segmented Stage Progress */}

      <div
        aria-hidden="true"
        className="flex h-1.5 gap-1 overflow-hidden rounded-full"
      >
        {stages.map((stage) => (
          <span
            key={stage._id}
            className={`min-w-0 flex-1 rounded-full ${
              stageStyles[stage.status]?.dot || "bg-slate-200"
            } ${stage.status === "not_started" ? "opacity-25" : ""}`}
          />
        ))}
      </div>

      {/* Detailed Stage Grid */}

      <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {stages.map((stage, index) => {
          const visual = getStageVisual(stage);

          const selected = selectedId === stage._id;

          const config = stageStyles[stage.status];

          const Icon = visual.Icon;

          return (
            <StageSurface
              key={stage._id}
              stage={stage}
              selected={selected}
              onSelect={onSelect}
              className={`relative flex min-w-0 flex-col gap-2 overflow-hidden rounded-lg border p-3 text-start transition-colors duration-200 ${
                selected
                  ? "border-blue-400 bg-blue-50/40"
                  : "border-slate-200 bg-white"
              } ${
                onSelect
                  ? "hover:border-blue-300 focus-visible:ring-2 focus-visible:ring-blue-300"
                  : ""
              }`}
            >
              {/* Selected Accent */}

              {selected && (
                <span className="absolute bottom-2 start-0 top-2 w-[3px] rounded-e-full bg-primary" />
              )}

              {/* Stage Identity */}

              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                    config?.classes ||
                    "border-slate-200 bg-slate-50 text-slate-500"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>

                <div className="min-w-0 flex-1">
                  <span className="text-caption font-medium text-slate-400">
                    {tr("projects.stage", "Stage", "المرحلة")}{" "}
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <p
                    dir="auto"
                    className={`break-words text-xs font-semibold leading-5 ${
                      selected ? "text-blue-700" : "text-slate-800"
                    }`}
                  >
                    {stage.name}
                  </p>
                </div>

                {selected && (
                  <CircleDot className="h-4 w-4 shrink-0 text-blue-600" />
                )}
              </div>

              {/* Status & Due Date */}

              <div className="flex min-w-0 flex-wrap items-center justify-between gap-1.5 border-t border-slate-100 pt-2">
                <StageBadge status={stage.status} tr={tr} />

                {stage.dueDate && (
                  <span
                    className={`inline-flex items-center gap-1 text-caption font-medium ${
                      visual.overdue ? "text-rose-600" : "text-slate-500"
                    }`}
                  >
                    <Clock className="h-3 w-3 shrink-0" />

                    {stageDate(stage.dueDate, locale)}
                  </span>
                )}
              </div>

              {visual.overdue && (
                <span className="text-caption font-medium text-rose-600">
                  {tr("projects.stats.overdue", "Overdue", "متأخرة")}
                </span>
              )}
            </StageSurface>
          );
        })}
      </div>
    </div>
  );
}

/* ========================================================================== */
/*                             STAGE FLOW HEADER                              */
/* ========================================================================== */

function StageFlowHeader({
  total,
  completed,
  active,
  skipped,
  tr,
}: {
  total: number;
  completed: number;
  active: number;
  skipped: number;
  tr: Translate;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
      {/* Section Identity */}

      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-foreground ring-1 ring-blue-100">
          <Layers3 className="h-4 w-4" />
        </span>

        <div className="min-w-0">
          <h3 className="text-sm font-semibold leading-5 text-slate-900">
            {tr(
              "projects.executionStages",
              "Execution stages",
              "مراحل التنفيذ",
            )}
          </h3>

          <p className="mt-0.5 text-caption leading-4 text-slate-500">
            <span className="font-semibold text-slate-700 tabular-nums">
              {completed}/{total}
            </span>{" "}
            {tr(
              "projects.stages.completed",
              "stages completed",
              "مراحل مكتملة",
            )}
            {skipped > 0 && (
              <>
                {" · "}
                {skipped}{" "}
                {tr("projects.stageStatus.skipped", "Skipped", "متخطاة")}
              </>
            )}
          </p>
        </div>
      </div>

      {/* Active Count */}

      <span
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 text-caption font-medium ${
          active > 0
            ? "border-blue-100 bg-blue-50 text-blue-700"
            : "border-slate-200 bg-slate-50 text-slate-500"
        }`}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            active > 0 ? "bg-blue-500" : "bg-slate-400"
          }`}
        />
        {active} {tr("projects.stages.active", "Active", "قيد التنفيذ")}
      </span>
    </div>
  );
}

/* ========================================================================== */
/*                          EMPTY / UNAVAILABLE STATE                         */
/* ========================================================================== */

function StageEmptyState({
  unavailable = false,
  tr,
}: {
  unavailable?: boolean;
  tr: Translate;
}) {
  return (
    <div
      className={`flex min-w-0 items-center gap-3 rounded-lg border border-dashed p-3.5 ${
        unavailable
          ? "border-amber-200 bg-amber-50/50"
          : "border-slate-200 bg-slate-50/50"
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
          unavailable
            ? "bg-amber-100 text-amber-600"
            : "bg-slate-100 text-slate-400"
        }`}
      >
        {unavailable ? (
          <AlertCircle className="h-4 w-4" />
        ) : (
          <Layers3 className="h-4 w-4" />
        )}
      </span>

      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-700">
          {unavailable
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

        <p className="mt-0.5 text-caption leading-5 text-slate-500">
          {unavailable
            ? tr(
                "projects.stagesUnavailable",
                "Refresh the project or check the API response.",
                "حدّث المشروع أو تحقق من استجابة الخادم.",
              )
            : tr(
                "projects.noStages",
                "No execution stages have been created.",
                "لم تُنشأ مراحل تنفيذ لهذا المشروع.",
              )}
        </p>
      </div>
    </div>
  );
}

/* ========================================================================== */
/*                            PROJECT STAGE FLOW                              */
/* ========================================================================== */

export function ProjectStageFlow({
  project,
  tr,
  locale = "en",
  selectedId,
  onSelect,
  compact = false,
  showSelectionSummary = true,
  showHeader = true,
}: {
  project: PortalProject;
  tr: Translate;
  locale?: string;
  selectedId?: string;
  onSelect?: (stage: ProjectStage) => void;
  compact?: boolean;
  showSelectionSummary?: boolean;
  showHeader?: boolean;
}) {
  /* ------------------------------------------------------------------------ */
  /* Actual Project Stages                                                    */
  /* ------------------------------------------------------------------------ */

  const stages = projectStages(project);

  /* ------------------------------------------------------------------------ */
  /* Missing Stage Data                                                       */
  /* ------------------------------------------------------------------------ */

  if (stages === null) {
    return <StageEmptyState unavailable tr={tr} />;
  }

  /* ------------------------------------------------------------------------ */
  /* Empty Stages                                                             */
  /* ------------------------------------------------------------------------ */

  if (!stages.length) {
    return <StageEmptyState tr={tr} />;
  }

  /* ------------------------------------------------------------------------ */
  /* Actual Statistics                                                        */
  /* ------------------------------------------------------------------------ */

  const completed = stages.filter(
    (stage) => stage.status === "completed",
  ).length;

  const skipped = stages.filter((stage) => stage.status === "skipped").length;

  const active = stages.filter(
    (stage) => stage.status === "in_progress",
  ).length;

  /* ------------------------------------------------------------------------ */
  /* Valid Selected Stage                                                     */
  /* ------------------------------------------------------------------------ */

  const selectedStage = stages.find((stage) => stage._id === selectedId);

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <section className="min-w-0 space-y-3">
      {/* Header */}

      {showHeader && (
        <StageFlowHeader
          total={stages.length}
          completed={completed}
          skipped={skipped}
          active={active}
          tr={tr}
        />
      )}

      {/* Stage Flow */}

      {compact ? (
        <CompactStageFlow
          stages={stages}
          tr={tr}
          selectedId={selectedStage?._id}
          onSelect={onSelect}
        />
      ) : (
        <DetailedStageFlow
          stages={stages}
          tr={tr}
          locale={locale}
          selectedId={selectedStage?._id}
          onSelect={onSelect}
        />
      )}

      {/* Selected Stage Information */}

      {showSelectionSummary && selectedStage && onSelect && (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <CircleDot className="h-3.5 w-3.5 shrink-0 text-blue-600" />

            <span className="shrink-0 text-caption text-slate-500">
              {tr("projects.viewingStage", "Viewing stage", "المرحلة المحددة")}:
            </span>

            <span
              dir="auto"
              className="min-w-0 break-words text-xs font-semibold text-slate-800"
            >
              {selectedStage.name}
            </span>
          </div>

          <StageBadge status={selectedStage.status} tr={tr} />
        </div>
      )}
    </section>
  );
}
