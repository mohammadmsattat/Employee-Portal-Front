import { useRef, useState } from "react";
import {
  ChevronRight,
  Folder,
  FolderOpen,
  List,
  Package,
  Code,
  Palette,
  Megaphone,
  Briefcase,
  Plus,
  MoreHorizontal,
  Check,
  X,
} from "@/components/icons";
import { useNavigate } from "react-router-dom"; // ✅ ضيفنا دي

import {
  canUpdateWorkspace,
  canDeleteWorkspace,
  canManageWorkspaceMembers,
  canCreateFolder,
  canUpdateFolder,
  canDeleteFolder,
  canManageFolderMembers,
  canCreateList,
  canUpdateList,
  canDeleteList,
  canManageListMembers,
} from "@/lib/permissions";

import { useFolderSidebar } from "@/hooks/Tasks/useFolderSidebar";
import { useFolderSidebarController } from "@/hooks/Tasks/useFolderSidebarController";
import { HierarchyActionsMenu } from "./HierarchyActionsMenu";

/* =========================
    ICON SYSTEM
  ========================= */

const WORKSPACE_ICONS = [
  Code,
  Palette,
  Megaphone,
  Briefcase,
  Folder,
  Package,
  List,
];

const getWorkspaceIcon = (workspaceId = "") => {
  let hash = 0;
  const value = String(workspaceId);

  for (let index = 0; index < value.length; index++) {
    hash = (hash * 31 + value.charCodeAt(index)) % 100000;
  }

  return WORKSPACE_ICONS[hash % WORKSPACE_ICONS.length];
};

const getWorkspaceColor = (workspaceId = "") => {
  const colors = [
    "text-blue-700",
    "text-green-700",
    "text-purple-700",
    "text-orange-700",
    "text-pink-700",
  ];

  let hash = 0;
  const value = String(workspaceId);

  for (let index = 0; index < value.length; index++) {
    hash = (hash * 31 + value.charCodeAt(index)) % 100000;
  }

  return colors[hash % colors.length];
};

/* Full-width rename editor, separate from the navigation button. */
const RenameEditor = ({ value, onChange, onSave, onCancel }) => {
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  const submit = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (busy.current || !value?.trim()) return;

    busy.current = true;
    setSaving(true);
    try {
      await onSave();
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          if (!busy.current) onCancel();
        }
      }}
      className="w-full min-w-0 space-y-1.5 rounded-md border border-blue-200 bg-blue-50/40 p-2"
    >
      <input
        autoFocus
        type="text"
        dir="auto"
        aria-label="Rename"
        title={value}
        value={value || ""}
        disabled={saving}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.nativeEvent.isComposing) {
            event.preventDefault();
          }
        }}
        className="block h-9 w-full min-w-0 max-w-full rounded-md border border-slate-200 bg-white px-2 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
      />
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="inline-flex min-h-7 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
        >
          <X className="h-3.5 w-3.5 shrink-0" />
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || !value?.trim()}
          className="inline-flex min-h-7 items-center gap-1 rounded-md bg-blue-600 px-2 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Check className="h-3.5 w-3.5 shrink-0" />
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
};

/* =========================
    SIDEBAR
  ========================= */

const FolderSidebar = ({
  onSelectList,
  onSelectContext,
  workspaceTree,
  refetchTree,

  onOpenWorkspaceModal,
  onOpenFolderModal,
  onOpenListModal,

  onOpenManageMembers,
  onOpenFolderMembers,
  onOpenListMembers,

  onOpenDeleteConfirm,
}) => {
  const navigate = useNavigate(); // ✅ ضيفنا دي

  const { state, actions } = useFolderSidebar({
    onSelectList,
    onSelectContext,
  });

  const { handleRename } = useFolderSidebarController({
    refetchTree,
  });

  /* =========================
      MODAL HANDLERS
    ========================= */

  const handleOpenWorkspaceModal = () => {
    onOpenWorkspaceModal?.();
  };

  const handleOpenFolderModal = (workspace) => {
    onOpenFolderModal?.(workspace);
  };

  const handleOpenListModal = (workspace, folder) => {
    onOpenListModal?.(workspace, folder);
  };

  const handleOpenManageMembers = (workspace) => {
    onOpenManageMembers?.(workspace);
  };

  const handleOpenFolderMembers = (workspace, folder) => {
    onOpenFolderMembers?.(workspace, folder);
  };

  const handleOpenListMembers = (workspace, folder, list) => {
    onOpenListMembers?.(workspace, folder, list);
  };

  const handleOpenDeleteConfirm = (type, item, workspaceId, folderId) => {
    onOpenDeleteConfirm?.(type, item, workspaceId, folderId);
  };

  const sidebarTitle =
    state.activeFolder?.name || state.activeWorkspace?.name || "Workspaces";

  return (
    <div className="h-full w-full min-w-0 max-w-full rounded-xl border bg-white p-2">
      {/* TOP */}
      <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border bg-slate-50 px-3 py-2.5">
        <div
          dir="auto"
          title={sidebarTitle}
          className="min-w-0 flex-1 truncate text-start text-sm font-semibold text-slate-700"
        >
          {sidebarTitle}
        </div>

        {state.user?.canCreateWorkspace && (
          <button
            type="button"
            onClick={handleOpenWorkspaceModal}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-200 hover:text-blue-600"
            title="Create Workspace"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* TREE */}
      {workspaceTree?.data?.map((workspace) => {
        const workspaceRole =
          workspace?.role || workspace?.workspaceRole || null;

        const canRenameWorkspace = canUpdateWorkspace(workspaceRole);
        const canRemoveWorkspace = canDeleteWorkspace(workspaceRole);
        const canManageWorkspaceUsers =
          canManageWorkspaceMembers(workspaceRole);
        const canAddFolder = canCreateFolder(workspaceRole);

        const hasWorkspaceActions =
          canRenameWorkspace ||
          canRemoveWorkspace ||
          canManageWorkspaceUsers ||
          canAddFolder;

        const isWorkspaceOpen = state.openWorkspaces[workspace._id];
        const WorkspaceIcon = getWorkspaceIcon(workspace._id);
        const workspaceColor = getWorkspaceColor(workspace._id);
        const isWorkspaceMenuOpen = state.menuWorkspace?._id === workspace._id;

        const isWorkspaceEditing =
          state.editingItem?.id === workspace._id &&
          state.editingItem?.type === "workspace";

        return (
          <div key={workspace._id} className="relative min-w-0">
            {/* WORKSPACE */}
            <div className="group/workspace flex min-w-0 items-center gap-1 justify-between rounded-lg px-2 py-1 hover:bg-slate-100">
              {isWorkspaceEditing ? (
                <RenameEditor
                  value={state.editName}
                  onChange={actions.setEditName}
                  onCancel={actions.cancelRename}
                  onSave={() =>
                    handleRename({
                      id: workspace._id,
                      type: "workspace",
                      name: state.editName,
                      cancelRename: actions.cancelRename,
                    })
                  }
                />
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => actions.toggleWorkspace(workspace)}
                    className="flex min-w-0 flex-1 items-center gap-1 text-start"
                  >
                    <ChevronRight
                      className={`h-4 w-4 shrink-0 transition-transform ${
                        isWorkspaceOpen ? "rotate-90" : ""
                      }`}
                    />

                    <div
                      className={`shrink-0 rounded-md p-1.5 ${workspaceColor}`}
                    >
                      <WorkspaceIcon className="h-5 w-5" />
                    </div>

                    <span
                      dir="auto"
                      title={workspace.name}
                      className="min-w-0 flex-1 text-start truncate text-[15px] font-semibold leading-5 text-slate-800"
                    >
                      {workspace.name}
                    </span>
                  </button>

                  {hasWorkspaceActions && (
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          actions.setMenuWorkspace(
                            isWorkspaceMenuOpen ? null : workspace,
                          );
                        }}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 focus-visible:ring-2 focus-visible:ring-blue-300"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>

                      <HierarchyActionsMenu
                        isOpen={isWorkspaceMenuOpen}
                        type="workspace"
                        menuRef={state.menuRef}
                        // ✅ ضفنا الـ Dashboard هنا
                        onOpenDashboard={
                          workspaceRole === "owner"
                            ? () => {
                                navigate(
                                  `/workspace/${workspace._id}/dashboard`,
                                );
                                actions.setMenuWorkspace(null);
                              }
                            : undefined
                        }
                        onRename={
                          canRenameWorkspace
                            ? () =>
                                actions.startRename({
                                  id: workspace._id,
                                  name: workspace.name,
                                  type: "workspace",
                                })
                            : undefined
                        }
                        onManageMembers={
                          canManageWorkspaceUsers
                            ? () => {
                                handleOpenManageMembers(workspace);
                                actions.setMenuWorkspace(null);
                              }
                            : undefined
                        }
                        onAddFolder={
                          canAddFolder
                            ? () => {
                                handleOpenFolderModal(workspace);
                                actions.setMenuWorkspace(null);
                              }
                            : undefined
                        }
                        onDelete={
                          canRemoveWorkspace
                            ? () => {
                                handleOpenDeleteConfirm(
                                  "workspace",
                                  workspace,
                                  workspace._id,
                                );
                                actions.setMenuWorkspace(null);
                              }
                            : undefined
                        }
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            {/* FOLDERS */}
            {isWorkspaceOpen && (
              <div className="ms-3 min-w-0 space-y-1">
                {workspace.folders?.map((folder) => {
                  const folderRole = folder?.role || folder?.folderRole || null;
                  const folderPermissionInput = { workspaceRole, folderRole };
                  const canRenameFolder = canUpdateFolder(
                    folderPermissionInput,
                  );
                  const canRemoveFolder = canDeleteFolder(
                    folderPermissionInput,
                  );
                  const canManageFolderUsers = canManageFolderMembers(
                    folderPermissionInput,
                  );
                  const canAddList = canCreateList(folderPermissionInput);

                  const hasFolderActions =
                    canRenameFolder ||
                    canRemoveFolder ||
                    canManageFolderUsers ||
                    canAddList;

                  const isFolderOpen = state.openFolders[folder._id];
                  const isFolderMenuOpen = state.menuFolder?._id === folder._id;
                  const isFolderEditing =
                    state.editingItem?.id === folder._id &&
                    state.editingItem?.type === "folder";

                  return (
                    <div
                      key={folder._id}
                      className="group/folder relative min-w-0"
                    >
                      <div className="flex min-w-0 items-center gap-1 justify-between rounded-md px-2 py-1 hover:bg-slate-50">
                        {isFolderEditing ? (
                          <RenameEditor
                            value={state.editName}
                            onChange={actions.setEditName}
                            onCancel={actions.cancelRename}
                            onSave={() =>
                              handleRename({
                                id: folder._id,
                                type: "folder",
                                name: state.editName,
                                workspaceId: workspace._id,
                                folderId: folder._id,
                                cancelRename: actions.cancelRename,
                              })
                            }
                          />
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                actions.toggleFolder(folder, workspace)
                              }
                              className="flex min-w-0 flex-1 items-center gap-2 text-start"
                            >
                              {isFolderOpen ? (
                                <FolderOpen className="h-4 w-4 shrink-0 text-blue-600" />
                              ) : (
                                <Folder className="h-4 w-4 shrink-0 text-slate-500" />
                              )}

                              <span
                                dir="auto"
                                title={folder.name}
                                className="min-w-0 flex-1 text-start truncate text-sm font-medium leading-5 text-slate-700"
                              >
                                {folder.name}
                              </span>
                            </button>

                            {hasFolderActions && (
                              <div className="relative shrink-0">
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    actions.setMenuFolder(
                                      isFolderMenuOpen ? null : folder,
                                    );
                                  }}
                                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 focus-visible:ring-2 focus-visible:ring-blue-300"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </button>

                                <HierarchyActionsMenu
                                  isOpen={isFolderMenuOpen}
                                  type="folder"
                                  menuRef={state.menuRef}
                                  onRename={
                                    canRenameFolder
                                      ? () =>
                                          actions.startRename({
                                            id: folder._id,
                                            name: folder.name,
                                            type: "folder",
                                          })
                                      : undefined
                                  }
                                  onAddList={
                                    canAddList
                                      ? () => {
                                          handleOpenListModal(
                                            workspace,
                                            folder,
                                          );
                                          actions.setMenuFolder(null);
                                        }
                                      : undefined
                                  }
                                  onManageFolderMembers={
                                    canManageFolderUsers
                                      ? () => {
                                          handleOpenFolderMembers(
                                            workspace,
                                            folder,
                                          );
                                          actions.setMenuFolder(null);
                                        }
                                      : undefined
                                  }
                                  onDelete={
                                    canRemoveFolder
                                      ? () => {
                                          handleOpenDeleteConfirm(
                                            "folder",
                                            folder,
                                            workspace._id,
                                          );
                                          actions.setMenuFolder(null);
                                        }
                                      : undefined
                                  }
                                />
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      {/* LISTS */}
                      {isFolderOpen && (
                        <div className="ms-4 min-w-0 border-s border-slate-200 ps-2">
                          {folder.lists?.map((list) => {
                            const directListRole =
                              list?.role || list?.listRole || null;
                            const listPermissionInput = {
                              workspaceRole,
                              folderRole,
                              listRole: directListRole,
                            };
                            const canRenameList =
                              canUpdateList(listPermissionInput);
                            const canRemoveList =
                              canDeleteList(listPermissionInput);
                            const canManageListUsers =
                              canManageListMembers(listPermissionInput);

                            const hasListActions =
                              canRenameList ||
                              canRemoveList ||
                              canManageListUsers;

                            const isActive = state.activeList === list._id;
                            const isListMenuOpen =
                              state.menuList?._id === list._id;
                            const isListEditing =
                              state.editingItem?.id === list._id &&
                              state.editingItem?.type === "list";

                            return (
                              <div
                                key={list._id}
                                className="group/list relative min-w-0"
                              >
                                <div className="flex min-w-0 items-center gap-1 justify-between px-1 py-1 text-sm">
                                  {isListEditing ? (
                                    <RenameEditor
                                      value={state.editName}
                                      onChange={actions.setEditName}
                                      onCancel={actions.cancelRename}
                                      onSave={() =>
                                        handleRename({
                                          id: list._id,
                                          type: "list",
                                          name: state.editName,
                                          workspaceId: workspace._id,
                                          folderId: folder._id,
                                          cancelRename: actions.cancelRename,
                                        })
                                      }
                                    />
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          actions.handleSelectList(
                                            list,
                                            workspace,
                                            folder,
                                          )
                                        }
                                        className={`
                                        flex min-w-0 flex-1 items-center gap-1.5
                                        rounded-md px-1.5 py-1 text-start
                                        text-[13px] text-slate-600 transition
                                        hover:bg-slate-50 hover:text-slate-800${isActive ? "bg-blue-50 font-medium text-blue-700" : ""}
                                              `}
                                      >
                                        <List className="h-3.5 w-3.5 shrink-0" />
                                        <span
                                          dir="auto"
                                          title={list.name}
                                          className="min-w-0 flex-1 text-start truncate text-[13px] font-normal leading-5"
                                        >
                                          {list.name}
                                        </span>
                                      </button>

                                      {hasListActions && (
                                        <div className="relative shrink-0">
                                          <button
                                            type="button"
                                            onClick={(event) => {
                                              event.stopPropagation();
                                              actions.setMenuList(
                                                isListMenuOpen ? null : list,
                                              );
                                            }}
                                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 focus-visible:ring-2 focus-visible:ring-blue-300"
                                          >
                                            <MoreHorizontal className="h-4 w-4" />
                                          </button>

                                          <HierarchyActionsMenu
                                            isOpen={isListMenuOpen}
                                            type="list"
                                            menuRef={state.menuRef}
                                            onRename={
                                              canRenameList
                                                ? () =>
                                                    actions.startRename({
                                                      id: list._id,
                                                      name: list.name,
                                                      type: "list",
                                                    })
                                                : undefined
                                            }
                                            onManageListMembers={
                                              canManageListUsers
                                                ? () => {
                                                    handleOpenListMembers(
                                                      workspace,
                                                      folder,
                                                      list,
                                                    );
                                                    actions.setMenuList(null);
                                                  }
                                                : undefined
                                            }
                                            onDelete={
                                              canRemoveList
                                                ? () => {
                                                    handleOpenDeleteConfirm(
                                                      "list",
                                                      list,
                                                      workspace._id,
                                                      folder._id,
                                                    );
                                                    actions.setMenuList(null);
                                                  }
                                                : undefined
                                            }
                                          />
                                        </div>
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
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
};

export default FolderSidebar;
