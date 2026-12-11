import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  BarChart3,
  Check,
  ChevronRight,
  Folder,
  FolderOpen,
  FolderPlus,
  List,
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

const COLORS = ["bg-blue-600", "bg-emerald-600", "bg-violet-600", "bg-amber-600", "bg-rose-600", "bg-cyan-600"];

const colorOf = (id = "") =>
  COLORS[[...String(id)].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COLORS.length];

type Action = { key: string; icon: any; run: () => void; danger?: boolean } | false;

/** The "…" menu of a workspace, folder or list. Hidden when there is nothing to do. */
const RowMenu = ({ actions }: { actions: Action[] }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const items = actions.filter(Boolean) as Exclude<Action, false>[];
  if (!items.length) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t("tasks.actions")}
          className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 lg:opacity-0 lg:focus-visible:opacity-100 lg:group-hover:opacity-100 lg:data-[state=open]:opacity-100"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="z-[70] w-52 rounded-2xl p-1.5">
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

type Props = {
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
const WorkspaceTree = ({ workspaceTree, activeListId, refetchTree, ...props }: Props) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useTopbar();
  const { handleRename } = useFolderSidebarController({ refetchTree });

  // Everything starts open; the user closes what they do not need
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [renaming, setRenaming] = useState<string | null>(null);
  const toggle = (id: string) => setClosed((all) => ({ ...all, [id]: !all[id] }));

  const rename = (id: string, type: "workspace" | "folder" | "list", name: string, workspaceId?: string, folderId?: string) =>
    handleRename({ id, type, name, workspaceId, folderId, cancelRename: () => setRenaming(null) });

  const workspaces: any[] = workspaceTree?.data || [];

  const row = (id: string, type: "workspace" | "folder" | "list", name: string, content: ReactNode, workspaceId?: string, folderId?: string) =>
    renaming === id ? (
      <RenameRow initial={name} onCancel={() => setRenaming(null)} onSave={(value) => rename(id, type, value, workspaceId, folderId)} />
    ) : (
      content
    );

  return (
    <nav className="rounded-3xl border border-slate-200 bg-white p-3">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="text-xs font-bold uppercase tracking-wide text-slate-400">{t("tasks.workspaces")}</h2>
        {user?.canCreateWorkspace && (
          <button
            type="button"
            onClick={props.onOpenWorkspaceModal}
            aria-label={t("tasks.menu.newWorkspace")}
            title={t("tasks.menu.newWorkspace")}
            className="rounded-full bg-blue-50 p-1.5 text-primary hover:bg-blue-100"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>

      {!workspaces.length && <p className="px-1 py-3 text-sm text-slate-400">{t("tasks.noWorkspaces")}</p>}

      {workspaces.map((workspace) => {
        const workspaceRole = workspace.role || workspace.workspaceRole || null;

        return (
          <div key={workspace._id} className="border-t border-slate-100 py-1 first:border-t-0">
            {row(
              workspace._id,
              "workspace",
              workspace.name,
              <div className="group flex items-center gap-1 rounded-2xl pe-1 hover:bg-slate-50">
                <button type="button" onClick={() => toggle(workspace._id)} aria-expanded={!closed[workspace._id]} className="flex min-w-0 flex-1 items-center gap-2 p-1.5 text-start">
                  <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white", colorOf(workspace._id))}>
                    {workspace.name?.charAt(0).toUpperCase()}
                  </span>
                  <span dir="auto" className="min-w-0 flex-1 truncate text-start text-sm font-bold text-slate-800">
                    {workspace.name}
                  </span>
                  <ChevronRight className={cn("h-4 w-4 shrink-0 text-slate-400 transition-transform", closed[workspace._id] ? "rtl:rotate-180" : "rotate-90")} />
                </button>
                <RowMenu
                  actions={[
                    workspaceRole === "owner" && { key: "dashboard", icon: BarChart3, run: () => navigate(`/workspace/${workspace._id}/dashboard`) },
                    canUpdateWorkspace(workspaceRole) && { key: "rename", icon: Pencil, run: () => setRenaming(workspace._id) },
                    canCreateFolder(workspaceRole) && { key: "addFolder", icon: FolderPlus, run: () => props.onOpenFolderModal?.(workspace) },
                    canManageWorkspaceMembers(workspaceRole) && { key: "members", icon: Users, run: () => props.onOpenManageMembers?.(workspace) },
                    canDeleteWorkspace(workspaceRole) && { key: "delete", icon: Trash2, danger: true, run: () => props.onOpenDeleteConfirm?.("workspace", workspace, workspace._id) },
                  ]}
                />
              </div>,
            )}

            {!closed[workspace._id] &&
              workspace.folders?.map((folder) => {
                const folderRole = folder.role || folder.folderRole || null;
                const roles = { workspaceRole, folderRole };
                const FolderIcon = closed[folder._id] ? Folder : FolderOpen;

                return (
                  <div key={folder._id} className="ms-4">
                    {row(
                      folder._id,
                      "folder",
                      folder.name,
                      <div className="group flex items-center gap-1 rounded-xl pe-1 hover:bg-slate-50">
                        <button type="button" onClick={() => toggle(folder._id)} aria-expanded={!closed[folder._id]} className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-start">
                          <FolderIcon className="h-4 w-4 shrink-0 text-slate-400" />
                          <span dir="auto" className="min-w-0 flex-1 truncate text-start text-sm font-medium text-slate-600">
                            {folder.name}
                          </span>
                        </button>
                        <RowMenu
                          actions={[
                            canUpdateFolder(roles) && { key: "rename", icon: Pencil, run: () => setRenaming(folder._id) },
                            canCreateList(roles) && { key: "addList", icon: ListTodo, run: () => props.onOpenListModal?.(workspace, folder) },
                            canManageFolderMembers(roles) && { key: "members", icon: Users, run: () => props.onOpenFolderMembers?.(workspace, folder) },
                            canDeleteFolder(roles) && { key: "delete", icon: Trash2, danger: true, run: () => props.onOpenDeleteConfirm?.("folder", folder, workspace._id) },
                          ]}
                        />
                      </div>,
                      workspace._id,
                      folder._id,
                    )}

                    {!closed[folder._id] && (
                      <div className="ms-4 border-s border-slate-200 ps-2">
                        {folder.lists?.map((list) => {
                          const listRoles = { ...roles, listRole: list.role || list.listRole || null };
                          const active = activeListId === list._id;

                          return (
                            <div key={list._id}>
                              {row(
                                list._id,
                                "list",
                                list.name,
                                <div className={cn("group flex items-center gap-1 rounded-xl pe-1", active ? "bg-blue-50" : "hover:bg-slate-50")}>
                                  <button
                                    type="button"
                                    onClick={() => props.onSelectList(list, workspace, folder)}
                                    aria-current={active}
                                    className={cn("flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-start", active ? "font-semibold text-primary" : "text-slate-600")}
                                  >
                                    <List className="h-3.5 w-3.5 shrink-0" />
                                    <span dir="auto" className="min-w-0 flex-1 truncate text-start text-sm">
                                      {list.name}
                                    </span>
                                  </button>
                                  <RowMenu
                                    actions={[
                                      canUpdateList(listRoles) && { key: "rename", icon: Pencil, run: () => setRenaming(list._id) },
                                      canManageListMembers(listRoles) && { key: "members", icon: Users, run: () => props.onOpenListMembers?.(workspace, folder, list) },
                                      canDeleteList(listRoles) && {
                                        key: "delete",
                                        icon: Trash2,
                                        danger: true,
                                        run: () => props.onOpenDeleteConfirm?.("list", list, workspace._id, folder._id),
                                      },
                                    ]}
                                  />
                                </div>,
                                workspace._id,
                                folder._id,
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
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
