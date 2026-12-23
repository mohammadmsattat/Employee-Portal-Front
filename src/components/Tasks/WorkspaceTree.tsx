import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  BarChart3,
  Check,
  ChevronRight,
  Folder,
  FolderOpen,
  FolderPlus,
  Inbox,
  Layers,
  ListChecks,
  ListTodo,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from "@/components/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useFolderSidebarController } from "@/hooks/Tasks/useFolderSidebarController";
import { useTopbar } from "@/hooks/Topbar/useTopbar";
import {
  canCreateFolder,
  canCreateList,
  canDeleteFolder,
  canDeleteList,
  canDeleteWorkspace,
  canManageFolderMembers,
  canManageListMembers,
  canManageWorkspaceMembers,
  canUpdateFolder,
  canUpdateList,
  canUpdateWorkspace,
} from "@/lib/permissions";
import { cn } from "@/lib/utils";

const COLORS = [
  "bg-blue-50 text-blue-600",
  "bg-emerald-50 text-emerald-600",
  "bg-violet-50 text-violet-600",
  "bg-amber-50 text-amber-600",
  "bg-rose-50 text-rose-600",
  "bg-cyan-50 text-cyan-600",
];

const isManager = (role?: string | null) => role === "owner" || role === "manager";

const colorOf = (id = "") =>
  COLORS[[...String(id)].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COLORS.length];

type Action = { key: string; icon: any; run: () => void; danger?: boolean } | false;

/** The "…" menu of a workspace, folder or list. Hidden when there is nothing to do. */
const RowMenu = ({ actions, light }: { actions: Action[]; light?: boolean }) => {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const items = actions.filter(Boolean) as Exclude<Action, false>[];
  // Keep the empty slot so names and arrows stay in one line down the menu
  if (!items.length) return <span className="w-7 shrink-0" />;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t("tasks.actions")}
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg lg:opacity-0 lg:focus-visible:opacity-100 lg:group-hover:opacity-100 lg:data-[state=open]:opacity-100",
            light ? "text-white hover:bg-white/20" : "text-slate-400 hover:bg-slate-200 hover:text-slate-700",
          )}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align={i18n.dir() === "rtl" ? "start" : "end"} className="z-[70] w-52 rounded-2xl p-1.5">
        {items.map(({ key, icon: Icon, run, danger }) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setOpen(false);
              run();
            }}
            className={cn(
              "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-slate-100",
              danger ? "text-red-600" : "text-slate-700",
            )}
          >
            <Icon className="h-4 w-4" />
            {t(`tasks.menu.${key}`)}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
};

const RenameRow = ({ initial, onSave, onCancel }: { initial: string; onSave: (name: string) => unknown; onCancel: () => void }) => {
  const { t } = useTranslation();
  const [name, setName] = useState(initial);

  return (
    <form
      className="flex items-center gap-1 py-1"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) onSave(name.trim());
      }}
    >
      <input
        autoFocus
        dir="auto"
        value={name}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && onCancel()}
        aria-label={t("tasks.menu.rename")}
        className="h-9 min-w-0 flex-1 rounded-xl border border-primary bg-white px-2 text-sm outline-none"
      />
      <button type="submit" aria-label={t("tasks.save")} className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50">
        <Check className="h-4 w-4" />
      </button>
      <button type="button" onClick={onCancel} aria-label={t("tasks.close")} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
        <X className="h-4 w-4" />
      </button>
    </form>
  );
};

/** One line of the menu: icon, name, open/close arrow, actions. Every line uses the same columns. */
const Row = ({ icon, name, indent, open, active, strong, onClick, menu, stats }: {
  icon: ReactNode;
  name: string;
  indent?: string;
  open?: boolean;
  active?: boolean;
  strong?: boolean;
  onClick: () => void;
  menu?: ReactNode;
  stats?: ReactNode;
}) => (
  <div className={cn("group flex h-11 items-center gap-1 rounded-2xl pe-1.5", indent, active ? "bg-primary text-white shadow-sm" : "hover:bg-slate-100")}>
    <button type="button" onClick={onClick} aria-expanded={open} aria-current={active} className="flex h-full min-w-0 flex-1 items-center gap-2.5 ps-1.5 text-start">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center">{icon}</span>
      <span
        title={name}
        className={cn("min-w-0 flex-1 truncate text-start text-sm", strong ? "font-bold" : "font-medium", !active && (strong ? "text-slate-900" : "text-slate-600"))}
      >
        <bdi>{name}</bdi>
      </span>
      <span className="flex w-4 shrink-0 justify-center">
        {open !== undefined && <ChevronRight className={cn("h-4 w-4 text-slate-400 transition-transform", open ? "rotate-90" : "rtl:rotate-180")} />}
      </span>
    </button>
    {stats || <span className="w-7 shrink-0" />}
    {menu || <span className="w-7 shrink-0" />}
  </div>
);

/** Opens the statistics of a workspace or folder. */
const StatsButton = ({ active, onClick }: { active: boolean; onClick: () => void }) => {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={t("tasks.overview.title")}
      title={t("tasks.overview.title")}
      className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg", active ? "bg-primary text-white" : "text-primary hover:bg-blue-100")}
    >
      <BarChart3 className="h-4 w-4" />
    </button>
  );
};

type Props = {
  activeStatsId?: string | null;
  onShowStats: (scope: "workspace" | "folder", id: string) => void;
  mine: boolean;
  onShowMine: () => void;
  loading?: boolean;
  error?: ReactNode;
  /** No card around the menu (inside the mobile drawer). */
  plain?: boolean;
  workspaceTree: any;
  activeListId?: string | null;
  onSelectList: (list: any, workspace: any, folder: any) => void;
  refetchTree: () => void;
  onOpenWorkspaceModal?: () => void;
  onOpenFolderModal?: (workspace: any) => void;
  onOpenListModal?: (workspace: any, folder: any) => void;
  onOpenManageMembers?: (workspace: any) => void;
  onOpenFolderMembers?: (workspace: any, folder: any) => void;
  onOpenListMembers?: (workspace: any, folder: any, list: any) => void;
  onOpenDeleteConfirm?: (type: string, item: any, workspaceId: string, folderId?: string) => void;
};

/** Workspaces, their folders and lists. Used by the desktop sidebar and the mobile drawer. */
const WorkspaceTree = ({ mine, onShowMine, loading, error, plain, workspaceTree, activeListId, activeStatsId, onShowStats, refetchTree, ...props }: Props) => {
  const { t } = useTranslation();
    const { user } = useTopbar();
  const { handleRename } = useFolderSidebarController({ refetchTree });

  const [renaming, setRenaming] = useState<string | null>(null);

  const rename = (id: string, type: "workspace" | "folder" | "list", name: string, workspaceId?: string, folderId?: string) =>
    handleRename({ id, type, name, workspaceId, folderId, cancelRename: () => setRenaming(null) });

  const workspaces: any[] = workspaceTree?.data || [];

  // One workspace and one folder are open at a time. Until the user picks,
  // that is where the selected list is, otherwise the first one.
  const [pickedWorkspace, setPickedWorkspace] = useState<string | null>();
  const [pickedFolder, setPickedFolder] = useState<string | null>();

  const holds = (folder: any) => folder.lists?.some((list) => list._id === activeListId);
  const currentWorkspace = workspaces.find((w) => w.folders?.some(holds)) || workspaces[0];
  const openWorkspaceId = pickedWorkspace === undefined ? currentWorkspace?._id : pickedWorkspace;
  const openFolders: any[] = workspaces.find((w) => w._id === openWorkspaceId)?.folders || [];
  const defaultFolderId = (openFolders.find(holds) || openFolders[0])?._id;
  const openFolderId = pickedFolder === undefined ? defaultFolderId : pickedFolder;

  const toggleWorkspace = (id: string) => {
    setPickedWorkspace(openWorkspaceId === id ? null : id);
    setPickedFolder(undefined);
  };
  const toggleFolder = (id: string) => setPickedFolder(openFolderId === id ? null : id);

  const row = (id: string, type: "workspace" | "folder" | "list", name: string, content: ReactNode, workspaceId?: string, folderId?: string) =>
    renaming === id ? (
      <RenameRow initial={name} onCancel={() => setRenaming(null)} onSave={(value) => rename(id, type, value, workspaceId, folderId)} />
    ) : (
      content
    );

  return (
    <nav className={cn(!plain && "rounded-[28px] bg-white/50 p-3 ring-1 ring-white/70 backdrop-blur-xl")}>
      <Row
        active={mine}
        strong
        onClick={onShowMine}
        name={t("tasks.myTasks")}
        icon={
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-xl", mine ? "bg-white/20" : "bg-blue-50 text-primary")}>
            <Inbox className="h-4 w-4" />
          </span>
        }
      />

      <div className="mb-1 mt-3 flex h-9 items-center justify-between border-t border-slate-100 pe-1.5 ps-1.5 pt-3">
        <h2 className="text-xs font-bold uppercase tracking-wide text-slate-400">{t("tasks.workspaces")}</h2>
        {user?.canCreateWorkspace && (
          <button
            type="button"
            onClick={props.onOpenWorkspaceModal}
            aria-label={t("tasks.menu.newWorkspace")}
            title={t("tasks.menu.newWorkspace")}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-primary hover:bg-blue-100"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>

      {error}
      {loading && [1, 2, 3, 4].map((n) => <div key={n} className="my-1 h-9 animate-pulse rounded-2xl bg-slate-100" />)}
      {!loading && !error && !workspaces.length && <p className="px-1.5 py-3 text-sm text-slate-400">{t("tasks.noWorkspaces")}</p>}

      {workspaces.map((workspace) => {
        const workspaceRole = workspace.role || workspace.workspaceRole || null;
        const workspaceOpen = openWorkspaceId === workspace._id;

        return (
          <div key={workspace._id} className="py-0.5">
            {row(
              workspace._id,
              "workspace",
              workspace.name,
              <Row
                strong
                open={workspaceOpen}
                name={workspace.name}
                onClick={() => toggleWorkspace(workspace._id)}
                icon={
                  <span className={cn("flex h-6 w-6 items-center justify-center rounded-lg", colorOf(workspace._id))}>
                    <Layers className="h-3.5 w-3.5" />
                  </span>
                }
                stats={
                  isManager(workspaceRole) && (
                    <StatsButton active={activeStatsId === workspace._id} onClick={() => onShowStats("workspace", workspace._id)} />
                  )
                }
                menu={
                  <RowMenu
                    actions={[
                      canUpdateWorkspace(workspaceRole) && { key: "rename", icon: Pencil, run: () => setRenaming(workspace._id) },
                      canCreateFolder(workspaceRole) && { key: "addFolder", icon: FolderPlus, run: () => props.onOpenFolderModal?.(workspace) },
                      canManageWorkspaceMembers(workspaceRole) && { key: "members", icon: Users, run: () => props.onOpenManageMembers?.(workspace) },
                      canDeleteWorkspace(workspaceRole) && { key: "delete", icon: Trash2, danger: true, run: () => props.onOpenDeleteConfirm?.("workspace", workspace, workspace._id) },
                    ]}
                  />
                }
              />,
            )}

            {workspaceOpen &&
              workspace.folders?.map((folder) => {
                const folderRole = folder.role || folder.folderRole || null;
                const roles = { workspaceRole, folderRole };
                const folderOpen = openFolderId === folder._id;
                const FolderIcon = folderOpen ? FolderOpen : Folder;

                return (
                  <div key={folder._id}>
                    {row(
                      folder._id,
                      "folder",
                      folder.name,
                      <Row
                        indent="ps-3"
                        open={folderOpen}
                        name={folder.lock ? `${folder.name} · ${t(`projectLock.tag.${folder.lock.status}`)}` : folder.name}
                        onClick={() => toggleFolder(folder._id)}
                        icon={<FolderIcon className="h-5 w-5 fill-amber-100 text-amber-500" />}
                        stats={
                          (isManager(workspaceRole) || isManager(folderRole)) && (
                            <StatsButton active={activeStatsId === folder._id} onClick={() => onShowStats("folder", folder._id)} />
                          )
                        }
                        menu={
                          <RowMenu
                            actions={[
                              !folder.lock && canUpdateFolder(roles) && { key: "rename", icon: Pencil, run: () => setRenaming(folder._id) },
                              !folder.lock && canCreateList(roles) && { key: "addList", icon: ListTodo, run: () => props.onOpenListModal?.(workspace, folder) },
                              !folder.lock && canManageFolderMembers(roles) && { key: "members", icon: Users, run: () => props.onOpenFolderMembers?.(workspace, folder) },
                              !folder.lock && canDeleteFolder(roles) && { key: "delete", icon: Trash2, danger: true, run: () => props.onOpenDeleteConfirm?.("folder", folder, workspace._id) },
                            ]}
                          />
                        }
                      />,
                      workspace._id,
                      folder._id,
                    )}

                    {folderOpen &&
                      folder.lists?.map((list) => {
                        const listRoles = { ...roles, listRole: list.role || list.listRole || null };
                        const active = !mine && activeListId === list._id;

                        return (
                          <div key={list._id}>
                            {row(
                              list._id,
                              "list",
                              list.name,
                              <Row
                                indent="ps-6"
                                active={active}
                                name={list.name}
                                onClick={() => props.onSelectList(list, workspace, folder)}
                                icon={<ListChecks className={cn("h-4 w-4", active ? "text-white" : "text-slate-400")} />}
                                menu={
                                  <RowMenu
                                    light={active}
                                    actions={[
                                      !folder.lock && canUpdateList(listRoles) && { key: "rename", icon: Pencil, run: () => setRenaming(list._id) },
                                      !folder.lock && canManageListMembers(listRoles) && { key: "members", icon: Users, run: () => props.onOpenListMembers?.(workspace, folder, list) },
                                      !folder.lock && canDeleteList(listRoles) && {
                                        key: "delete",
                                        icon: Trash2,
                                        danger: true,
                                        run: () => props.onOpenDeleteConfirm?.("list", list, workspace._id, folder._id),
                                      },
                                    ]}
                                  />
                                }
                              />,
                              workspace._id,
                              folder._id,
                            )}
                          </div>
                        );
                      })}
                  </div>
                );
              })}
          </div>
        );
      })}
    </nav>
  );
};

export default WorkspaceTree;
