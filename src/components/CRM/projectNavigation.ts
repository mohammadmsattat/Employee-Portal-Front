export type ProjectSection =
  | "overview"
  | "execution"
  | "schedule"
  | "information";

export type ProjectDateFocus =
  | "start"
  | "deadline";

export const projectUrl = (
  projectId: string,

  section: ProjectSection = "execution",

  stageId?: string,

  date?: ProjectDateFocus,
) => {
  const params = new URLSearchParams({
    section,
  });

  if (stageId) {
    params.set("stageId", stageId);
  }

  if (
    date &&
    section === "schedule"
  ) {
    params.set("date", date);
  }

  return `/projects/${encodeURIComponent(projectId)}?${params.toString()}`;
};