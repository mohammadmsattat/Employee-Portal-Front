import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "@/components/icons";
import { lateStageOf, projectClient, projectStages, type ProjectStage } from "@/components/CRM/ProjectExecution";
import { formatShortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { deadlineOf } from "./ProjectCard";
import { parseDate, progressOf, STATUS_DOT, type Project } from "./projectMeta";

// Shared with the column titles above the rows
export const ROW_GRID =
  "grid grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1.6fr)_minmax(0,1.1fr)_minmax(0,1fr)] items-center gap-4 px-4";

/** The one thing the manager has to do next, in the same words the project page uses. */
const nextStep = (project: Project, current: ProjectStage | undefined, stages: ProjectStage[], today: Date, t: (key: string, options?: any) => string) => {
  const status = project.status || "";
  if (["delivered", "closed", "cancelled"].includes(status)) return { text: "—", tone: "text-slate-400" };
  if (!stages.length) return { text: t("projects.next.noStages"), tone: "text-slate-400" };
  if (!current) {
    return { text: t(status === "final_review" ? "projects.next.deliver" : "projects.next.review"), tone: "text-emerald-700" };
  }
  const late = lateStageOf(project);
  if (late) {
    const due = parseDate(late.dueDate);
    const days = due ? Math.max(1, Math.round((today.setHours(0, 0, 0, 0) - due.getTime()) / 86400000)) : 1;
    return { text: t("projects.next.late", { count: days }), tone: "text-red-600" };
  }
  if (current.status === "not_started") {
    const startsOn = (current as any).autoStart ? parseDate(current.startDate) : null;
    return startsOn && startsOn.getTime() > today.getTime()
      ? { text: t("projects.next.startsOn", { date: formatShortDate(startsOn) }), tone: "text-slate-500" }
      : { text: t("projects.next.start"), tone: "text-primary" };
  }
  return { text: t("projects.next.work"), tone: "text-foreground" };
};

const ProjectRow = ({ project, today }: { project: Project; today: Date }) => {
  const { t } = useTranslation();
  const stages = projectStages(project) || [];
  const current = stages.find((stage) => !["completed", "skipped"].includes(stage.status));
  const step = nextStep(project, current, stages, new Date(today), t);
  const deadline = deadlineOf(project, today, t);
  const progress = progressOf(project);
  const client = projectClient(project);
  const due = parseDate(project.dueDate);
  const status = project.status || "unknown";

  return (
    <Link
      to={`/projects/${project._id}`}
      className={cn(ROW_GRID, "group py-3 transition hover:bg-blue-50/60", ["cancelled", "closed"].includes(status) && "opacity-60 grayscale")}
    >
      <div className="min-w-0">
        <p className="truncate text-body font-semibold text-foreground">
          <bdi>{project.title || "—"}</bdi>
        </p>
        <p className="flex min-w-0 items-center gap-1.5 text-caption text-muted-foreground">
          <span className={cn("h-2 w-2 shrink-0 rounded-full", STATUS_DOT[status] || "bg-slate-300")} />
          <span className="truncate">
            {t(`projects.status.${status}`, { defaultValue: t("projects.status.unknown") })}
            {client && <> · <bdi>{client}</bdi></>}
            {project.number && <> · <bdi>{project.number}</bdi></>}
          </span>
        </p>
      </div>

      <div className="min-w-0">
        <p className="truncate text-label font-semibold text-foreground">
          <bdi>{current?.name || "—"}</bdi>
        </p>
        {current && (
          <p className="text-caption text-muted-foreground">
            {t("projectDetails.now.stageOf", { n: stages.indexOf(current) + 1, total: stages.length })}
          </p>
        )}
      </div>

      <p className={cn("flex min-w-0 items-center gap-1.5 text-label font-semibold", step.tone)}>
        <span className="truncate">{step.text}</span>
        {step.text !== "—" && <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition group-hover:opacity-100 rtl:rotate-180" />}
      </p>

      <div className="flex min-w-0 items-center gap-2">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-blue-100/70">
          <div className="h-full rounded-full bg-brand" style={{ width: `${progress ?? 0}%` }} />
        </div>
        <span className="w-9 text-end text-label font-semibold tabular-nums text-foreground"><bdi dir="ltr">
          {progress === null ? "—" : `${progress}%`}
        </bdi></span>
      </div>

      <div className="min-w-0 text-end">
        <p className={cn("truncate text-label font-semibold", deadline.tone)}>{deadline.text}</p>
        {due && <p className="text-caption text-muted-foreground">{formatShortDate(due)}</p>}
      </div>
    </Link>
  );
};

export default ProjectRow;
