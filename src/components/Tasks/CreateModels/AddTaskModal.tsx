// AddTaskModal.jsx - نسخة محدثة مع دعم المرفقات

import { useTranslation } from "react-i18next";
import { ClipboardList, ListChecks } from "@/components/icons";
import { useAddTaskModal } from "@/hooks/Tasks/CreateModels/useCreateTaskModal";
import TaskForm from "./TaskForm";
import { useEffect } from "react";
import { Modal } from "@/components/ui/modal";

const AddTaskModal = ({ isOpen, onClose, listId, workspaceId, allLists }) => {
  const { t } = useTranslation();

  const {
    data,
    formData,
    setFormData,
    handleFieldChange,
    handleSubmit,
    isLoading,
    errors,
    // ✅ NEW: attachments props
    pendingFiles,
    addPendingFile,
    removePendingFile,
  } = useAddTaskModal({
    isOpen,
    onClose,
    listId,
  });

  // ✅ استخدام useEffect بدلاً من التنفيذ المباشر
  useEffect(() => {
    if (isOpen && workspaceId && formData.workspace !== workspaceId) {
      setFormData((prev) => ({
        ...prev,
        workspace: workspaceId || "",
      }));
    }
  }, [isOpen, workspaceId, formData.workspace, setFormData]);

  // ✅ تحديث الـ List عند تغيير الـ workspace أو listId
  useEffect(() => {
    if (isOpen && listId && formData.list !== listId) {
      setFormData((prev) => ({
        ...prev,
        list: listId || "",
      }));
    }
  }, [isOpen, listId, formData.list, setFormData]);

  if (!isOpen) return null;

  // الحصول على الـ List الحالية
  const currentList = allLists?.find((l) => l._id === formData.list);

  return (
    <Modal
      open={isOpen}
      onClose={() => !isLoading && onClose()}
      title={t("tasks.createTask")}
      icon={<ClipboardList className="h-5 w-5" />}
      className="sm:max-w-3xl"
    >
      {currentList && (
        <p className="text-xs text-slate-500 mb-4 flex items-center gap-1">
          <ListChecks className="h-3 w-3" />
          {t("tasks.inList") || "In list"}: {currentList.name}
          {currentList.folderName && (
            <span className="text-slate-400">
              ({currentList.folderName})
            </span>
          )}
        </p>
      )}

      <TaskForm
        mode="task"
        formData={formData}
        setFormData={setFormData}
        handleFieldChange={handleFieldChange}
        onSubmit={handleSubmit}
        isLoading={isLoading}
        t={t}
        staffData={data?.data}
        lists={allLists || []}
        onClose={onClose}
        errors={errors}
        // ✅ NEW: attachments props
        pendingFiles={pendingFiles}
        addPendingFile={addPendingFile}
        removePendingFile={removePendingFile}
        canUpload={true}
      />
    </Modal>
  );
};

export default AddTaskModal;
