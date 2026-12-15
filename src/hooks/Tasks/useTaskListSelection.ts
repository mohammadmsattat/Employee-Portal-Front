// The list being viewed: picked in the sidebar or taken from the URL.
import { useEffect, useState } from "react";
import { resolveEffectiveListRole } from "@/lib/permissions";

// A list's role depends on the workspace and folder it sits in.
const withEffectiveRole = (list: any, workspace: any, folder: any) => {
  const workspaceRole = workspace?.role || workspace?.workspaceRole || null;
  const folderRole = folder?.role || folder?.folderRole || null;

  const listRole = resolveEffectiveListRole({
    workspaceRole,
    folderRole,
    listRole: list?.role || list?.listRole || null,
  });

  return {
    normalizedList: { ...list, listRole, effectiveRole: listRole },
    workspaceRole,
    folderRole,
    listRole,
  };
};

export const useTaskListSelection = (
  workspaceTree: any,
  { workspaceId, folderId, listId, type }: Record<"workspaceId" | "folderId" | "listId" | "type", string | null>,
  onListSelected: () => void,
) => {
  const [selectedList, setSelectedList] = useState<any>(null);
  const [selectedContext, setSelectedContext] = useState<any>(null);

  useEffect(() => {
    const tree = Array.isArray(workspaceTree)
      ? workspaceTree
      : workspaceTree?.data || [];

    if (!tree.length) return;

    const workspace = tree.find(
      (workspaceItem) => workspaceItem._id === workspaceId,
    );

    if (!workspace) return;

    if (type === "workspace") {
      setSelectedList(null);

      setSelectedContext({
        workspace,
        workspaceRole: workspace.role || workspace.workspaceRole || null,
      });

      return;
    }

    let foundFolder = null;

    for (const folder of workspace.folders || []) {
      const folderMatches = folder._id === folderId;

      const containsList = folder.lists?.some((list) => list._id === listId);

      if (folderMatches || containsList) {
        foundFolder = folder;
        break;
      }
    }

    if (type === "folder" && foundFolder) {
      setSelectedList(null);

      setSelectedContext({
        workspace,
        folder: foundFolder,
        workspaceRole: workspace.role || workspace.workspaceRole || null,
        folderRole: foundFolder.role || foundFolder.folderRole || null,
      });

      return;
    }

    const foundList = foundFolder?.lists?.find((list) => list._id === listId);

    if (foundList && ["list", "task", "subtask"].includes(type || "")) {
      const { normalizedList, ...roles } = withEffectiveRole(foundList, workspace, foundFolder);

      setSelectedList(normalizedList);

      setSelectedContext({
        workspace,
        folder: foundFolder,
        list: normalizedList,
        ...roles,
      });
    }
  }, [workspaceTree, workspaceId, folderId, listId, type]);

  const selectList = (list, workspace, folder) => {
    const { normalizedList, ...roles } = withEffectiveRole(list, workspace, folder);

    setSelectedList(normalizedList);
    onListSelected();

    setSelectedContext({
      workspace,
      folder,
      list: normalizedList,
      ...roles,
    });
  };

  const clearList = () => {
    setSelectedList(null);
    setSelectedContext(null);
  };

  return { selectedList, selectedContext, selectList, clearList };
};
