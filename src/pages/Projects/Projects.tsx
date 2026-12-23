import { Fragment, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { usePageHeader } from "@/hooks/usePageHeader";
import { useIsPhone } from "@/components/home/HomeCard";
import { FilterButton, FilterSheet } from "@/components/requests/Filters";
import { AlertCircle, FolderKanban, RefreshCw, Search, X } from "@/components/icons";
import ProjectCard from "@/components/projects/ProjectCard";
import ProjectRow, { ROW_GRID } from "@/components/projects/ProjectRow";
import { FILTERS, GROUPS, matchesFilter, projectGroup, searchText, sortProjects, type Filter, type Sort } from "@/components/projects/projectMeta";
import { useProjects } from "@/hooks/CRM/useProjects";
import { cn } from "@/lib/utils";

const PAGE = 12;
const PAGE_PHONE = 8;

// the three pills on a phone, with their colours
const PILLS: { key: Filter; box: string }[] = [
  { key: "active", box: "bg-[hsl(223_52%_42%)] text-[#fff]" },
  { key: "attention", box: "bg-brand/30 text-foreground" },
  { key: "overdue", box: "bg-destructive/15 text-destructive" },
];

const Projects = () => {
  const { t } = useTranslation();
  usePageHeader(t("projects.title"));
  const phone = useIsPhone();
  const page = phone ? PAGE_PHONE : PAGE;
  const { projects, loading, error, refetch } = useProjects();
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("priority");
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(page);
  const today = useMemo(() => new Date(), []);

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((key) => [key, projects.filter((p: any) => matchesFilter(p, key, today)).length])),
    [projects, today],
  );

  const keyword = search.trim().toLowerCase();
  const shown = useMemo(
    () => sortProjects(projects.filter((p: any) => matchesFilter(p, filter, today) && (!keyword || searchText(p).includes(keyword))), sort, today),
    [projects, filter, keyword, sort, today],
  );

  const [sheet, setSheet] = useState(false);
  const sheetCount = (filter !== "all" ? 1 : 0) + (sort !== "priority" ? 1 : 0);

  // phone, most urgent first: grouped, with a small heading where the group changes
  const grouped = phone && sort === "priority";
  const ordered = useMemo(
    () => (grouped ? [...shown].sort((a: any, b: any) => GROUPS.indexOf(projectGroup(a, today)) - GROUPS.indexOf(projectGroup(b, today))) : shown),
    [grouped, shown, today],
  );

  const pick = (next: Filter) => {
    setFilter(next);
    setVisible(page);
  };

  return (
    <div className="space-y-4 py-1">
      {projects.length > 0 && (
        <div className="space-y-3 md:flex md:flex-wrap md:items-center md:justify-between md:gap-3 md:space-y-0 md:rounded-[22px] md:bg-white md:p-3">
          {/* phone: three pills, the wider the count the wider the pill */}
          <div className="flex items-end gap-1.5 pt-1 md:hidden">
            {PILLS.map(({ key, box }) => (
              <button
                key={key}
                type="button"
                onClick={() => pick(filter === key ? "all" : key)}
                aria-pressed={filter === key}
                className="min-w-0 text-start"
                style={{ flex: `${counts[key] ?? 0} 1 4.75rem` }}
              >
                <span className="block truncate px-1 pb-1 text-caption text-muted-foreground">{t(key === "attention" ? "projects.phone.pillAttention" : `projects.filters.${key}`)}</span>
                <span className={cn("flex h-11 items-center rounded-full px-4 text-label font-semibold transition", box, filter === key && "ring-2 ring-foreground")}>
                  <bdi>{counts[key] ?? 0}</bdi>
                </span>
              </button>
            ))}
          </div>

          {/* Groups with their counts: one tap narrows the list */}
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 max-md:hidden sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
            {FILTERS.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => pick(key)}
                className={cn(
                  "flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-label font-semibold transition",
                  filter === key ? "bg-primary text-white" : "bg-slate-100 text-foreground hover:bg-slate-200",
                )}
              >
                {t(`projects.filters.${key}`)}
                <span className={cn("text-caption", filter === key ? "text-white/80" : "text-muted-foreground")}>{counts[key]}</span>
              </button>
            ))}
          </div>

          <div className="flex gap-2 md:min-w-[380px] md:flex-1 md:justify-end">
            <label className="relative block flex-1 md:max-w-sm">
              <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setVisible(page);
                }}
                placeholder={t(phone ? "projects.phone.search" : "projects.search")}
                className="h-11 w-full rounded-full border-0 bg-slate-100 pe-10 ps-11 max-md:h-10 max-md:bg-white text-body text-foreground outline-none placeholder:text-muted-foreground focus:bg-white focus:ring-2 focus:ring-primary/30"
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label={t("projects.clearSearch")} className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              )}
            </label>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as Sort)}
              aria-label={t("projects.sort.label")}
              className="h-11 rounded-full border-0 bg-slate-100 px-4 text-label font-semibold text-foreground outline-none focus:bg-white focus:ring-2 focus:ring-primary/30 max-md:hidden sm:w-52"
            >
              {(["priority", "deadline", "name"] as Sort[]).map((key) => (
                <option key={key} value={key}>
                  {t(`projects.sort.${key}`)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={loading}
              aria-label={t("projects.refresh")}
              title={t("projects.refresh")}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-foreground transition hover:bg-primary hover:text-white disabled:opacity-50 max-md:hidden"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </button>
            <div className="flex gap-2 md:hidden">
              <FilterButton count={sheetCount} onClick={() => setSheet(true)} ns="projects" />
              <button
                type="button"
                onClick={() => void refetch()}
                disabled={loading}
                aria-label={t("projects.refresh")}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-foreground disabled:opacity-50"
              >
                <RefreshCw className={cn("h-[18px] w-[18px]", loading && "animate-spin")} />
              </button>
            </div>
          </div>
        </div>
      )}

      {loading && !projects.length ? (
        <div className="space-y-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-white/60 max-md:h-[230px]" />
          ))}
        </div>
      ) : error && !projects.length ? (
        <Message icon={AlertCircle} title={t("projects.errorTitle")} text={typeof error === "string" ? error : ""}>
          <button type="button" onClick={() => void refetch()} className="mt-4 h-11 rounded-full bg-primary px-6 text-label font-semibold text-white hover:bg-portal-hover shadow-pill">
            {t("projects.retry")}
          </button>
        </Message>
      ) : !projects.length ? (
        <Message icon={FolderKanban} title={t("projects.emptyTitle")} text={t("projects.emptyText")}>
          <button type="button" onClick={() => void refetch()} className="mt-4 h-11 rounded-full bg-white px-6 text-label font-semibold text-primary hover:bg-white/70">
            {t("projects.refresh")}
          </button>
        </Message>
      ) : !shown.length ? (
        <Message icon={Search} title={t("projects.noMatch")}>
          <button
            type="button"
            onClick={() => {
              setFilter("all");
              setSearch("");
            }}
            className="mt-4 h-11 rounded-full bg-white px-6 text-label font-semibold text-primary hover:bg-white/70"
          >
            {t("projects.clearFilters")}
          </button>
        </Message>
      ) : (
        <>
          {phone ? (
            <div className="stagger grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {ordered.slice(0, visible).map((project: any, index: number, list: any[]) => {
                const group = projectGroup(project, today);
                const heading = grouped && (index === 0 || projectGroup(list[index - 1], today) !== group);
                return (
                  <Fragment key={project._id}>
                    {heading && <h2 className="col-span-full px-2 pt-2 text-label font-medium text-muted-foreground">{t(`projects.phone.${group}`)}</h2>}
                    <ProjectCard project={project} today={today} />
                  </Fragment>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-[22px] bg-white">
              <div className="min-w-[720px]">
                <div className={cn(ROW_GRID, "border-b border-slate-200 py-2 text-caption font-medium text-muted-foreground")}>
                  {["project", "stage", "next", "progress", "deadline"].map((key) => (
                    <span key={key} className="last:text-end">
                      {t(`projects.columns.${key}`)}
                    </span>
                  ))}
                </div>
                <div className="divide-y divide-slate-100">
                  {ordered.slice(0, visible).map((project: any) => (
                    <ProjectRow key={project._id} project={project} today={today} />
                  ))}
                </div>
              </div>
            </div>
          )}

          {ordered.length > visible && (
            <div className="flex justify-center pt-2">
              <button type="button" onClick={() => setVisible(visible + page)} className="h-11 rounded-full bg-white px-8 text-label font-semibold text-primary hover:bg-white/70">
                {t("projects.showMore")}
              </button>
            </div>
          )}
        </>
      )}

      {sheet && (
        <FilterSheet
          ns="projects"
          count={sheetCount}
          onClose={() => setSheet(false)}
          onClear={() => {
            setFilter("all");
            setSort("priority");
            setVisible(page);
          }}
          groups={[
            {
              label: t("projects.filters.label"),
              value: filter,
              options: FILTERS.filter((key) => key !== "all").map((key) => ({ value: key, label: `${t(`projects.filters.${key}`)} (${counts[key]})` })),
              onChange: (value) => pick(value as Filter),
            },
          ]}
          extra={
            <section>
              <h3 className="mb-2 px-1 text-caption font-medium uppercase tracking-wide text-muted-foreground">{t("projects.sort.label")}</h3>
              <div className="flex flex-wrap gap-2">
                {(["priority", "deadline", "name"] as Sort[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSort(key)}
                    className={cn("h-10 rounded-full px-4 text-label font-semibold transition", sort === key ? "bg-primary text-white" : "bg-white text-foreground")}
                  >
                    {t(`projects.sort.${key}`)}
                  </button>
                ))}
              </div>
            </section>
          }
        />
      )}
    </div>
  );
};

const Message = ({ icon: Icon, title, text, children }: { icon: any; title: string; text?: string; children?: React.ReactNode }) => (
  <div className="flex flex-col items-center surface px-6 py-14 text-center">
    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-primary">
      <Icon className="h-6 w-6" />
    </span>
    <h2 className="mt-4 text-section font-semibold text-foreground">{title}</h2>
    {text && <p className="mt-1 max-w-sm text-label text-muted-foreground">{text}</p>}
    {children}
  </div>
);

export default Projects;
