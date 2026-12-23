// What a project list needs to know about a project: its group, its deadline, its order.
import { currentStageName, lateStageOf, projectClient, relationName, type PortalProject } from "@/components/CRM/ProjectExecution";

export type Project = PortalProject;
export type Filter = "all" | "active" | "attention" | "overdue" | "completed";
export type Sort = "priority" | "deadline" | "name";

export const FILTERS: Filter[] = ["all", "active", "attention", "overdue", "completed"];

const ACTIVE = ["new", "planning", "in_progress", "waiting_client", "waiting_external", "final_review"];
const COMPLETED = ["delivered", "closed"];
// Waiting for someone else, or waiting to be checked
const ATTENTION = ["waiting_client", "waiting_external", "final_review"];

export const STATUS_DOT: Record<string, string> = {
  new: "bg-slate-400",
  planning: "bg-indigo-500",
  in_progress: "bg-blue-500",
  waiting_client: "bg-amber-500",
  waiting_external: "bg-orange-500",
  final_review: "bg-purple-500",
  delivered: "bg-emerald-500",
  closed: "bg-slate-500",
  cancelled: "bg-red-500",
};

export const isActive = (project: Project) => ACTIVE.includes(project.status || "");

const dayNumber = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;

// "2026-12-25" means that day here, not midnight UTC
export const parseDate = (value?: string | null): Date | null => {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  const date = match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const progressOf = (project: Project): number | null => {
  if (project.progress === null || project.progress === undefined || project.progress === "") return null;
  const value = Number(project.progress);
  return Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : null;
};

/** Days until the deadline: negative when it has passed, null when there is none. */
export const daysLeft = (project: Project, today: Date): number | null => {
  const due = parseDate(project.dueDate);
  return due ? dayNumber(due) - dayNumber(today) : null;
};

// Late: the project is past its deadline, or one of its stages is
export const isOverdue = (project: Project, today: Date) => {
  const days = daysLeft(project, today);
  return isActive(project) && ((days !== null && days < 0) || Boolean(lateStageOf(project)));
};

export const matchesFilter = (project: Project, filter: Filter, today: Date) => {
  switch (filter) {
    case "active":
      return isActive(project);
    case "attention":
      return ATTENTION.includes(project.status || "");
    case "overdue":
      return isOverdue(project, today);
    case "completed":
      return COMPLETED.includes(project.status || "");
    default:
      return true;
  }
};

// Late first, then due within a week, then the other running ones, then finished
const urgency = (project: Project, today: Date) => {
  const days = daysLeft(project, today);
  if (isOverdue(project, today)) return 0;
  if (isActive(project) && days !== null && days <= 7) return 1;
  if (isActive(project)) return 2;
  return COMPLETED.includes(project.status || "") ? 3 : 4;
};

export const sortProjects = (projects: Project[], sort: Sort, today: Date) =>
  [...projects].sort((a, b) => {
    if (sort === "name") return (a.title || "").localeCompare(b.title || "");
    if (sort === "priority" && urgency(a, today) !== urgency(b, today)) return urgency(a, today) - urgency(b, today);
    const aDue = parseDate(a.dueDate)?.getTime() ?? Infinity;
    const bDue = parseDate(b.dueDate)?.getTime() ?? Infinity;
    return aDue - bDue || (a.title || "").localeCompare(b.title || "");
  });

export const searchText = (project: Project) =>
  [project.title, project.number, projectClient(project), relationName(project.managerId), currentStageName(project)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

export const managerOf = (project: Project) => {
  const manager: any = typeof project.managerId === "object" ? project.managerId : null;
  return { name: manager?.fullName || manager?.name || "", image: manager?.profileImage as string | undefined };
};

// Phone list: the ones that need a look first, then the running ones, then the finished
export const GROUPS = ["attention", "active", "done", "other"] as const;
export type Group = (typeof GROUPS)[number];

export const projectGroup = (project: Project, today: Date): Group => {
  if (isOverdue(project, today) || ATTENTION.includes(project.status || "")) return "attention";
  if (isActive(project)) return "active";
  return COMPLETED.includes(project.status || "") ? "done" : "other";
};
