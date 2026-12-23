import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CalendarDays, Layers3 } from "@/components/icons";
import { currentStageName, lateStageOf, projectClient } from "@/components/CRM/ProjectExecution";
import { PersonAvatar } from "@/components/people/PersonAvatar";
import { formatShortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { daysLeft, isActive, managerOf, parseDate, progressOf, STATUS_DOT, type Project } from "./projectMeta";

/** How the deadline reads: one short phrase and the colour that says if it matters. */
export const deadlineOf = (project: Project, today: Date, t: (key: string, options?: any) => string) => {
  const days = daysLeft(project, today);

  if (project.status === "cancelled") return { text: t("projects.deadline.cancelled"), tone: "text-slate-400" };
  if (["delivered", "closed"].includes(project.status || "")) return { text: t("projects.deadline.completed"), tone: "text-emerald-600" };
  if (days === null) return { text: t("projects.deadline.none"), tone: "text-slate-400" };
  if (days < 0 && isActive(project)) return { text: t("projects.deadline.late", { count: -days }), tone: "text-red-600" };
  if (days === 0) return { text: t("projects.deadline.today"), tone: "text-amber-600" };
  if (days === 1) return { text: t("projects.deadline.tomorrow"), tone: "text-amber-600" };
  return { text: t("projects.deadline.left", { count: days }), tone: days <= 7 ? "text-amber-600" : "text-slate-500" };
};

const ProjectCard = ({ project, today }: { project: Project; today: Date }) => {
  const { t } = useTranslation();
  const deadline = deadlineOf(project, today, t);
  const progress = progressOf(project);
  const client = projectClient(project);
  // a late stage is named here, so it is clear why the project counts as late
  const lateStage = isActive(project) ? lateStageOf(project) : undefined;
  const stage = lateStage?.name || currentStageName(project);
  const manager = managerOf(project);
  const due = parseDate(project.dueDate);
  const status = project.status || "unknown";

  return (
    <Link
      to={`/projects/${project._id}`}
      className={cn(
        "group flex min-w-0 flex-col surface p-5 lift hover:bg-white/80 max-md:rounded-[22px] max-md:bg-white max-md:p-4 sm:p-6",
        ["cancelled", "closed"].includes(status) && "opacity-60 grayscale",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2 text-label font-semibold text-foreground">
          <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", STATUS_DOT[status] || "bg-slate-300")} />
          <span className="truncate">{t(`projects.status.${status}`, { defaultValue: t("projects.status.unknown") })}</span>
        </span>
        {project.number && (
          <span className="shrink-0 text-caption text-muted-foreground">
            <bdi>{project.number}</bdi>
          </span>
        )}
      </div>

      <h2 className="mt-3 line-clamp-2 text-section font-semibold text-foreground">
        {project.title || "—"}
      </h2>
      {client && (
        <p className="mt-0.5 truncate text-label text-muted-foreground">
          <bdi>{client}</bdi>
        </p>
      )}

      {stage && (
        <p className="mt-3 flex items-center gap-1.5 text-label text-slate-600 max-md:mt-2.5 max-md:inline-flex max-md:max-w-full max-md:self-start max-md:rounded-full max-md:bg-secondary max-md:px-2.5 max-md:py-1 max-md:text-caption max-md:text-foreground" title={t("projects.currentStage")}>
          <Layers3 className={cn("h-4 w-4 shrink-0", lateStage ? "text-red-600" : "text-primary")} />
          <span className="truncate">
            <bdi>{stage}</bdi>
          </span>
          {lateStage && <span className="shrink-0 font-semibold text-red-600">{t("projectDetails.overdueWord")}</span>}
        </p>
      )}

      <div className="mt-auto pt-5 max-md:pt-4">
        <div className="mb-1.5 flex items-center justify-between text-caption text-muted-foreground max-md:hidden">
          <span>{t("projects.progress")}</span>
          <span className="font-semibold text-foreground">{progress === null ? "—" : `${progress}%`}</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-blue-100/70">
            <div className="h-full rounded-full bg-brand animate-bar max-md:bg-[hsl(223_52%_42%)] ltr:origin-left rtl:origin-right" style={{ width: `${progress ?? 0}%` }} />
          </div>
          <span className="text-label font-semibold text-foreground md:hidden">{progress === null ? "—" : `${progress}%`}</span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className={cn("flex items-center gap-1.5 text-label font-semibold", deadline.tone)}>
              <CalendarDays className="h-4 w-4 shrink-0" />
              <span className="truncate">{deadline.text}</span>
            </p>
            {due && <p className="ms-[22px] text-caption text-muted-foreground">{formatShortDate(due)}</p>}
          </div>
          {manager.name && (
            <span className="flex min-w-0 items-center gap-2" title={t("projects.manager")}>
              <PersonAvatar name={manager.name} image={manager.image} className="h-8 w-8 text-caption" />
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

export default ProjectCard;
