import i18n from "i18next";
import { pickedDay } from "@/utils/dateLimits";
// hooks/SubTasks/useCreateSubTask.ts

import { useState, useMemo, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useGetAllStaffQuery } from "@/rtk/Staff/StaffApi";
import { useCreateSubTaskMutation } from "@/rtk/Tasks/subTasksApi";

// ===== Types =====
type Props = {
  taskId: string;
  workspaceId: string;
  onClose: () => void;
  refetchTasks: () => void;
  isOpen: boolean;
};

interface FormState {
  title: string;
  description: string;
  priority: string;
  status: string;
  assignedTo: string[];
  dueDate: Date | null;
  startDate?: Date;
}

interface ValidationErrors {
  title?: string;
  priority?: string;
  status?: string;
  assignedTo?: string;
  dueDate?: string;
}

// ===== Default Values =====
const INITIAL_FORM_STATE: FormState = {
  title: "",
  description: "",
  priority: "medium",
  status: "todo",
  assignedTo: [],
  dueDate: null,
};

export const useCreateSubTask = ({
  taskId,
  workspaceId,
  onClose,
  refetchTasks,
  isOpen,
}: Props) => {
  const { toast } = useToast();
  const [createSubTask, { isLoading }] = useCreateSubTaskMutation();
  const [errors, setErrors] = useState<ValidationErrors>({});

  // Get current user from localStorage
  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  }, []);

  // Fetch all staff members
  const { data } = useGetAllStaffQuery({});

  const [formData, setFormData] = useState<FormState>(INITIAL_FORM_STATE);

  // ===== Reset form when modal opens =====
  useEffect(() => {
    if (isOpen) {
      setFormData(INITIAL_FORM_STATE);
      setErrors({});
    }
  }, [isOpen]);

  // ===== Reset form when taskId changes =====
  useEffect(() => {
    if (isOpen && taskId) {
      setFormData(INITIAL_FORM_STATE);
      setErrors({});
    }
  }, [taskId, isOpen]);

  // ===== Helper: Check if date is in the past =====
  const isDateInPast = (date: string | Date): boolean => {
    const selectedDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return selectedDate < today;
  };

  // ===== Validate a single field =====
  const validateField = (field: string, value: any): boolean => {
    const newErrors = { ...errors };

    switch (field) {
      case "title":
        if (!value?.trim()) {
          newErrors.title = i18n.t("taskForms.subtaskTitleRequired");
        } else if (value.trim().length < 3) {
          newErrors.title = i18n.t("taskForms.titleMin");
        } else if (value.trim().length > 100) {
          newErrors.title = i18n.t("taskForms.titleMax");
        } else {
          delete newErrors.title;
        }
        break;

      case "status":
        if (!value) {
          newErrors.status = i18n.t("taskForms.statusRequired");
        } else {
          delete newErrors.status;
        }
        break;

      case "priority":
        if (!value) {
          newErrors.priority = i18n.t("taskForms.priorityRequired");
        } else {
          delete newErrors.priority;
        }
        break;

      case "assignedTo":
        if (!Array.isArray(value) || value.length === 0) {
          newErrors.assignedTo = i18n.t("taskForms.assignRequired");
        } else {
          delete newErrors.assignedTo;
        }
        break;

      case "dueDate":
        if (!value) {
          newErrors.dueDate = i18n.t("taskForms.dueRequired");
        } else if (isDateInPast(value)) {
          newErrors.dueDate = i18n.t("taskForms.duePast");
        } else {
          delete newErrors.dueDate;
        }
        break;

      default:
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ===== Validate all fields =====
  const validateAll = (): boolean => {
    const fieldsToValidate: { field: string; value: any }[] = [
      { field: "title", value: formData.title },
      { field: "status", value: formData.status },
      { field: "priority", value: formData.priority },
      { field: "assignedTo", value: formData.assignedTo },
      { field: "dueDate", value: formData.dueDate },
    ];

    let isValid = true;
    const newErrors: ValidationErrors = {};

    fieldsToValidate.forEach(({ field, value }) => {
      switch (field) {
        case "title":
          if (!value?.trim()) {
            newErrors.title = i18n.t("taskForms.subtaskTitleRequired");
            isValid = false;
          } else if (value.trim().length < 3) {
            newErrors.title = i18n.t("taskForms.titleMin");
            isValid = false;
          } else if (value.trim().length > 100) {
            newErrors.title = i18n.t("taskForms.titleMax");
            isValid = false;
          }
          break;

        case "status":
          if (!value) {
            newErrors.status = i18n.t("taskForms.statusRequired");
            isValid = false;
          }
          break;

        case "priority":
          if (!value) {
            newErrors.priority = i18n.t("taskForms.priorityRequired");
            isValid = false;
          }
          break;

        case "assignedTo":
          if (!Array.isArray(value) || value.length === 0) {
            newErrors.assignedTo = i18n.t("taskForms.assignRequired");
            isValid = false;
          }
          break;

        case "dueDate":
          if (!value) {
            newErrors.dueDate = i18n.t("taskForms.dueRequired");
            isValid = false;
          } else if (isDateInPast(value)) {
            newErrors.dueDate = i18n.t("taskForms.duePast");
            isValid = false;
          }
          break;
      }
    });

    setErrors(newErrors);
    return isValid;
  };

  // ===== Handle field change with validation =====
  const handleFieldChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    validateField(field, value);
  };
  const addAssignee = (userId: string) => {
    if (!userId) return;

    const normalizedUserId = userId === "me" ? String(user?._id || "") : userId;

    if (!normalizedUserId) return;

    const nextAssignedTo = Array.from(
      new Set([...formData.assignedTo, normalizedUserId]),
    );

    handleFieldChange("assignedTo", nextAssignedTo);
  };

  const removeAssignee = (userId: string) => {
    const nextAssignedTo = formData.assignedTo.filter((id) => id !== userId);

    handleFieldChange("assignedTo", nextAssignedTo);
  };

  const toggleAssignee = (userId: string) => {
    const normalizedUserId = userId === "me" ? String(user?._id || "") : userId;

    if (!normalizedUserId) return;

    if (formData.assignedTo.includes(normalizedUserId)) {
      removeAssignee(normalizedUserId);
    } else {
      addAssignee(normalizedUserId);
    }
  };

  // ===== Reset form and errors =====
  const reset = () => {
    setFormData(INITIAL_FORM_STATE);
    setErrors({});
  };

  // ===== Handle form submission =====
  const handleSubmit = async () => {
    // Validate all fields before submission
    if (!validateAll()) {
      toast({
        title: i18n.t("taskForms.checkFields"),
        description: i18n.t("taskForms.fillRequired"),
        variant: "destructive",
      });
      return;
    }

    if (!user) {
      toast({
        title: i18n.t("taskForms.error"),
        description: i18n.t("taskForms.notSignedIn"),
        variant: "destructive",
      });
      return;
    }

    try {
      const payload = {
        title: formData.title.trim(),
        description: formData.description?.trim() || "",
        status: formData.status,
        priority: formData.priority,

        assignedTo: formData.assignedTo,

        dueDate: pickedDay(formData.dueDate),
        startDate: pickedDay(formData.startDate),
      };

      await createSubTask({
        taskId,
        data: payload,
      }).unwrap();

      toast({
        title: i18n.t("taskForms.success"),
        description: i18n.t("taskForms.subtaskCreated"),
      });

      reset();
      refetchTasks();
      onClose();
    } catch (error: any) {
      console.error("Error creating subtask:", error);

      const errorMessage = error?.data?.message || i18n.t("taskForms.subtaskFailed");

      toast({
        title: i18n.t("taskForms.error"),
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  return {
    data,
    formData,
    setFormData,
    handleFieldChange,

    addAssignee,
    removeAssignee,
    toggleAssignee,

    handleSubmit,
    isLoading,
    errors,
    reset,
  };
};
