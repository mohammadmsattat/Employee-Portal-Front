import i18n from "i18next";
// Popups opened from the folder sidebar: create, members and delete.
import { useState } from "react";
import { AddWorkspaceModal } from "@/components/Tasks/CreateModels/AddWorkspaceModal";
import AddFolderModal from "@/components/Tasks/CreateModels/AddFolderModal";
import { AddListModal } from "@/components/Tasks/CreateModels/AddListModal";
import { ManageMembersModal } from "@/components/Tasks/UpdatesModels/ManageMembersModal";
import { FolderMembersModal } from "@/components/Tasks/UpdatesModels/FolderMembersModal";
import { ListMembersModal } from "@/components/Tasks/UpdatesModels/ManageListMembersModal";
import DeleteConfirmModal from "@/components/DeleteConfirmModal";
import { useFolderSidebarController } from "@/hooks/Tasks/useFolderSidebarController";

export const useTasksSidebarModals = (refetchTree: () => void) => {
  const {
    deleteState,
    setDeleteState,
    deleteLoading,
    handleDelete,
    requestDelete,
  } = useFolderSidebarController({
    refetchTree,
  });

  const [sidebarModals, setSidebarModals] = useState({
    workspaceModal: false,
    folderModal: false,
    listModal: false,
    manageMembers: false,
    folderMembers: false,
    listMembers: false,
  });

  const [modalData, setModalData] = useState({
    workspace: null,
    folder: null,
    list: null,
  });

  const openWorkspaceModal = () => {
    setSidebarModals((prev) => ({ ...prev, workspaceModal: true }));
  };

  const openFolderModal = (workspace) => {
    setModalData((prev) => ({ ...prev, workspace }));
    setSidebarModals((prev) => ({ ...prev, folderModal: true }));
  };

  const openListModal = (workspace, folder) => {
    setModalData((prev) => ({ ...prev, workspace, folder }));
    setSidebarModals((prev) => ({ ...prev, listModal: true }));
  };

  const openManageMembers = (workspace) => {
    setModalData((prev) => ({ ...prev, workspace }));
    setSidebarModals((prev) => ({ ...prev, manageMembers: true }));
  };

  const openFolderMembers = (workspace, folder) => {
    setModalData((previous) => ({
      ...previous,
      workspace,
      folder,
    }));

    setSidebarModals((previous) => ({
      ...previous,
      folderMembers: true,
    }));
  };

  const openListMembers = (workspace, folder, list) => {
    setModalData((previous) => ({
      ...previous,
      workspace,
      folder,
      list,
    }));

    setSidebarModals((previous) => ({
      ...previous,
      listMembers: true,
    }));
  };

  const openDeleteConfirm = (type, item, workspaceId, folderId) => {
    requestDelete({ type, item, workspaceId, folderId });
  };

  const closeAllSidebarModals = () => {
    setSidebarModals({
      workspaceModal: false,
      folderModal: false,
      listModal: false,
      manageMembers: false,
      folderMembers: false,
      listMembers: false,
    });
    setModalData({
      workspace: null,
      folder: null,
      list: null,
    });
    setDeleteState({ open: false });
  };

  return {
    sidebarModals,
    modalData,
    deleteState,
    setDeleteState,
    deleteLoading,
    handleDelete,
    closeAllSidebarModals,
    // Handlers the sidebars take as props
    openers: {
      onOpenWorkspaceModal: openWorkspaceModal,
      onOpenFolderModal: openFolderModal,
      onOpenListModal: openListModal,
      onOpenManageMembers: openManageMembers,
      onOpenFolderMembers: openFolderMembers,
      onOpenListMembers: openListMembers,
      onOpenDeleteConfirm: openDeleteConfirm,
    },
  };
};

export const TasksSidebarModals = ({
  modals,
  workspaceId,
  refetchTree,
}: {
  modals: ReturnType<typeof useTasksSidebarModals>;
  workspaceId?: string;
  refetchTree: () => void;
}) => {
  const {
    sidebarModals,
    modalData,
    deleteState,
    setDeleteState,
    deleteLoading,
    handleDelete,
    closeAllSidebarModals,
  } = modals;

  return (
    <>
      <AddWorkspaceModal
        isOpen={sidebarModals.workspaceModal}
        onClose={closeAllSidebarModals}
      />

      <AddFolderModal
        isOpen={sidebarModals.folderModal}
        onClose={closeAllSidebarModals}
        workspaceId={modalData.workspace?._id}
        refetchTree={refetchTree}
      />

      <AddListModal
        isOpen={sidebarModals.listModal}
        onClose={closeAllSidebarModals}
        workspaceId={
          modalData.workspace?._id || workspaceId
        }
        folderId={modalData.folder?._id}
        refetchTree={refetchTree}
      />

      <ManageMembersModal
        isOpen={sidebarModals.manageMembers}
        onClose={closeAllSidebarModals}
        workspace={modalData.workspace}
      />

      <FolderMembersModal
        isOpen={sidebarModals.folderMembers}
        folder={modalData.folder}
        workspace={modalData.workspace}
        onClose={closeAllSidebarModals}
      />

      <ListMembersModal
        isOpen={sidebarModals.listMembers}
        onClose={closeAllSidebarModals}
        list={modalData.list}
        workspace={modalData.workspace}
        folderId={modalData.folder?._id}
      />

      <DeleteConfirmModal
        isOpen={deleteState.open}
        loading={deleteLoading}
        title={deleteState.type ? i18n.t(`taskForms.deleteType.${deleteState.type}`) : ""}
        description={i18n.t("taskForms.deleteTree", { name: deleteState.name })}
        stateName={deleteState.name}
        onClose={() => setDeleteState({ open: false })}
        onConfirm={() => {
          handleDelete();
        }}
      />
    </>
  );
};
