import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, FolderKanban, RefreshCw, Search, X } from "@/components/icons";
import ProjectCard from "@/components/projects/ProjectCard";
import { FILTERS, matchesFilter, searchText, sortProjects, type Filter, type Sort } from "@/components/projects/projectMeta";
import { useProjects } from "@/hooks/CRM/useProjects";
import { cn } from "@/lib/utils";

const PAGE = 12;

const Projects = () => {
  const { t } = useTranslation();
  const { projects, loading, error, refetch } = useProjects();
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("priority");
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(PAGE);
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

  const pick = (next: Filter) => {
    setFilter(next);
    setVisible(PAGE);
  };

  return (
    <div className="space-y-4 py-1">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-foreground sm:text-[40px]">{t("projects.title")}</h1>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={loading}
          aria-label={t("projects.refresh")}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-foreground transition hover:bg-primary hover:text-white disabled:opacity-50"
        >
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
        </button>
      </header>

      {projects.length > 0 && (
        <div className="space-y-3">
          {/* Groups with their counts: one tap narrows the list */}
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
            {FILTERS.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => pick(key)}
                className={cn(
                  "flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-label font-semibold transition",
                  filter === key ? "bg-primary text-white" : "bg-white/60 text-foreground hover:bg-white",
                )}
              >
                {t(`projects.filters.${key}`)}
                <span className={cn("text-caption", filter === key ? "text-white/80" : "text-muted-foreground")}>{counts[key]}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative block flex-1">
              <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setVisible(PAGE);
                }}
                placeholder={t("projects.search")}
                className="h-11 w-full rounded-full border-0 bg-white/60 pe-10 ps-11 text-body text-foreground outline-none placeholder:text-muted-foreground focus:bg-white focus:ring-2 focus:ring-primary/30"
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
              className="h-11 rounded-full border-0 bg-white/60 px-4 text-label font-semibold text-foreground outline-none focus:bg-white focus:ring-2 focus:ring-primary/30 sm:w-52"
            >
              {(["priority", "deadline", "name"] as Sort[]).map((key) => (
                <option key={key} value={key}>
                  {t(`projects.sort.${key}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {loading && !projects.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-[230px] animate-pulse rounded-[28px] bg-white/60" />
          ))}
        </div>
      ) : error && !projects.length ? (
        <Message icon={AlertCircle} title={t("projects.errorTitle")} text={typeof error === "string" ? error : ""}>
          <button type="button" onClick={() => void refetch()} className="mt-4 h-11 rounded-full bg-primary px-6 text-label font-semibold text-white hover:bg-portal-hover">
            {t("projects.retry")}
          </button>
        </Message>
      ) : !projects.length ? (
        <Message icon={FolderKanban} title={t("projects.emptyTitle")} text={t("projects.emptyText")} />
      ) : !shown.length ? (
        <Message icon={Search} title={t("projects.noMatch")}>
          <button
            type="button"
            onClick={() => {
              setFilter("all");
              setSearch("");
            }}
            className="mt-4 h-11 rounded-full bg-white px-6 text-label font-semibold text-primary hover:bg-blue-50"
          >
            {t("projects.clearFilters")}
          </button>
        </Message>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {shown.slice(0, visible).map((project: any) => (
              <ProjectCard key={project._id} project={project} today={today} />
            ))}
          </div>
          {shown.length > visible && (
            <div className="flex justify-center pt-2">
              <button type="button" onClick={() => setVisible(visible + PAGE)} className="h-11 rounded-full bg-white px-8 text-label font-semibold text-primary hover:bg-blue-50">
                {t("projects.showMore")}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const Message = ({ icon: Icon, title, text, children }: { icon: any; title: string; text?: string; children?: React.ReactNode }) => (
  <div className="flex flex-col items-center rounded-[28px] bg-white/50 ring-1 ring-white/70 backdrop-blur-xl px-6 py-14 text-center">
    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-primary">
      <Icon className="h-6 w-6" />
    </span>
    <h2 className="mt-4 text-section font-semibold text-foreground">{title}</h2>
    {text && <p className="mt-1 max-w-sm text-label text-muted-foreground">{text}</p>}
    {children}
  </div>
);

export default Projects;
