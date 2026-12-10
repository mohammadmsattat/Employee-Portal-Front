// components/SubTasks/AddSubTaskModal.tsx

import { useCreateSubTask } from "@/hooks/Tasks/CreateModels/useCreateSubTask";
import { ListChecks } from "@/components/icons";
import TaskForm from "./TaskForm";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { Modal } from "@/components/ui/modal";

// ===== Types =====
interface AddSubTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  taskId: string;
  listId: string;
  workspaceId: string;
  refetchTasks: () => void;
}

const AddSubTaskModal = ({
  isOpen,
  onClose,
  taskId,
  listId,
  workspaceId,
  refetchTasks,
}: AddSubTaskModalProps) => {
  const { t } = useTranslation();

  const {
    data,
    formData,
    setFormData,
    handleFieldChange,
    handleSubmit,
    isLoading,
    errors,
    reset,
  } = useCreateSubTask({
    taskId,
    workspaceId,
    onClose,
    refetchTasks,
    isOpen,
  });

  // ===== Clean up form when modal closes =====
  useEffect(() => {
    if (!isOpen) {
      const timeout = setTimeout(() => {
        reset();
      }, 300);
      return () => clearTimeout(timeout);
    }
  }, [isOpen, reset]);

  // ===== Don't render if not open or missing required data =====
  if (!isOpen || !taskId || !workspaceId) return null;

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={t("tasks.createSubTask") || "Create Subtask"}
      icon={<ListChecks className="h-5 w-5" />}
      className="sm:max-w-3xl"
    >
      <TaskForm
        mode="subtask"
        formData={formData}
        setFormData={setFormData}
        handleFieldChange={handleFieldChange}
        onSubmit={handleSubmit}
        isLoading={isLoading}
        t={t}
        staffData={data?.data}
        onClose={onClose}
        errors={errors}
      />
    </Modal>
  );
};

export default AddSubTaskModal;
