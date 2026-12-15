import i18n from "i18next";
import { useState } from "react";

import { toast } from "@/hooks/use-toast";

import {
  useDeleteWorkspaceMutation,
  useUpdateWorkspaceMutation,
} from "@/rtk/Tasks/workspaceApi";

import {
  useDeleteFolderMutation,
  useUpdateFolderMutation,
} from "@/rtk/Tasks/folderApi";

import {
  useDeleteListMutation,
  useUpdateListMutation,
} from "@/rtk/Tasks/listApi";

type DeleteType = "workspace" | "folder" | "list";

export const useFolderSidebarController = ({ refetchTree }) => {
  const [deleteState, setDeleteState] = useState<{
    open: boolean;
    id?: string;
    type?: DeleteType;
    workspaceId?: string;
    folderId?: string;
    name?: string;
  }>({
    open: false,
  });

  const [deleteLoading, setDeleteLoading] = useState(false);

  const [updateWorkspace] = useUpdateWorkspaceMutation();
  const [updateFolder] = useUpdateFolderMutation();
  const [updateList] = useUpdateListMutation();

  const [deleteWorkspace] = useDeleteWorkspaceMutation();
  const [deleteFolder] = useDeleteFolderMutation();
  const [deleteList] = useDeleteListMutation();

  /* =========================
     RENAME
  ========================= */

  const handleRename = async ({
    id,
    type,
    name,
    workspaceId,
    folderId,
    cancelRename,
  }) => {
    try {
      if (!name?.trim()) {
        toast({
          title: i18n.t("taskForms.invalidName"),
          description: i18n.t("taskForms.nameEmpty"),
          variant: "destructive",
        });

        return;
      }

      if (type === "workspace") {
        await updateWorkspace({
          id,
          data: { name },
        }).unwrap();
      }

      if (type === "folder") {
        await updateFolder({
          workspaceId,
          folderId,
          data: { name },
        }).unwrap();
      }

      if (type === "list") {
        await updateList({
          workspaceId,
          id,
          folderId,
          data: { name },
        }).unwrap();
      }

      cancelRename?.();

      toast({
        title: i18n.t("taskForms.updated"),
        description: i18n.t("taskForms.renamed"),
      });

      refetchTree?.();
    } catch (err) {
      console.error(err);

      toast({
        title: i18n.t("taskForms.renameFailed"),
        description: i18n.t("taskForms.renameFailedText"),
        variant: "destructive",
      });
    }
  };

  /* =========================
     DELETE VALIDATION
  ========================= */

  const validateDelete = ({ type, item }) => {
    if (type === "workspace") {
      if (item?.folders?.length > 0) {
        return {
          allowed: false,
          reason: i18n.t("taskForms.hasFolders"),
        };
      }
    }

    if (type === "folder") {
      if (item?.lists?.length > 0) {
        return {
          allowed: false,
          reason: i18n.t("taskForms.hasLists"),
        };
      }
    }

    return {
      allowed: true,
    };
  };

  /* =========================
     OPEN DELETE MODAL
  ========================= */

  const requestDelete = ({ type, item, workspaceId, folderId }) => {
    const validation = validateDelete({
      type,
      item,
    });

    if (!validation.allowed) {
      toast({
        title: i18n.t("taskForms.deleteBlocked"),
        description: validation.reason,
        variant: "destructive",
      });

      return;
    }

    setDeleteState({
      open: true,
      id: item._id,
      type,
      folderId,
      workspaceId,
      name: item.name,
    });
  };

  /* =========================
     DELETE
  ========================= */

  const handleDelete = async () => {
    try {
      if (!deleteState.id || !deleteState.type) return;

      setDeleteLoading(true);

      if (deleteState.type === "workspace") {
        await deleteWorkspace(deleteState.id).unwrap();
      }

      if (deleteState.type === "folder") {
        await deleteFolder({
          workspaceId: deleteState.workspaceId,
          id: deleteState.id,
        }).unwrap();
      }

      if (deleteState.type === "list") {
        await deleteList({
          workspaceId: deleteState.workspaceId,
          folderId: deleteState.folderId,
          id: deleteState.id,
        }).unwrap();
      }

      toast({
        title: i18n.t("taskForms.deleted"),
        description: i18n.t("taskForms.deletedText"),
      });

      setDeleteState({
        open: false,
      });

      refetchTree?.();
    } catch (err) {
      console.error(err);

      toast({
        title: i18n.t("taskForms.deleteFailed"),
        description: i18n.t("taskForms.deleteFailedText"),
        variant: "destructive",
      });
    } finally {
      setDeleteLoading(false);
    }
  };

  return {
    deleteState,
    setDeleteState,
    deleteLoading,

    handleRename,
    handleDelete,
    requestDelete,
  };
};
