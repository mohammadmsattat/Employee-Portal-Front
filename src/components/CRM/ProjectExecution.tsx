import {
  CheckCircle2,
  Circle,
  Play,
  SkipForward,
} from "@/components/icons";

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

/** The first stage that is past its due date and not finished. */
export const lateStageOf = (project: PortalProject) =>
  (projectStages(project) || []).find(isStageOverdue);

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
/*                            PROJECT STAGE FLOW                              */
/* ========================================================================== */
