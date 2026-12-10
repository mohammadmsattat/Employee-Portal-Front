// Delete, archive and quick-edit actions of the tasks table.
import {
  useDeleteTaskMutation,
  useUpdateTaskMutation,
  useArchiveTaskMutation,
  useUnarchiveTaskMutation,
} from "@/rtk/Tasks/tasksApi";
import { useDeleteSubTaskMutation } from "@/rtk/Tasks/subTasksApi";
import { useToast } from "@/hooks/use-toast";

export const useTaskActions = (selectedList: any, refetchTasks: () => unknown) => {
  const { toast } = useToast();

  const [deleteTask] = useDeleteTaskMutation();
  const [deleteSubTask] = useDeleteSubTaskMutation();
  const [updateTask] = useUpdateTaskMutation();
  const [archiveTask] = useArchiveTaskMutation();
  const [unarchiveTask] = useUnarchiveTaskMutation();

  const handleDeleteTask = async (taskId) => {
    if (!selectedList?._id) return;

    try {
      await deleteTask({
        listId: selectedList._id,
        taskId,
      }).unwrap();

      refetchTasks();
    } catch (error) {
      toast({
        title: "Delete failed",
        description: error?.data?.message || "Could not delete task.",
        variant: "destructive",
      });
    }
  };

  const handleArchiveTask = async (task) => {
    if (!selectedList?._id) return;

    try {
      await archiveTask({
        listId: selectedList._id,
        taskId: task._id,
      }).unwrap();

      toast({
        title: "Task archived",
        description: `"${task.title}" has been archived.`,
      });
    } catch (error) {
      toast({
        title: "Archive failed",
        description: error?.data?.message || "Could not archive task.",
        variant: "destructive",
      });
    }
  };

  const handleUnarchiveTask = async (task) => {
    if (!selectedList?._id) return;

    try {
      await unarchiveTask({
        listId: selectedList._id,
        taskId: task._id,
      }).unwrap();

      toast({
        title: "Task unarchived",
        description: `"${task.title}" has been restored.`,
      });
    } catch (error) {
      toast({
        title: "Unarchive failed",
        description: error?.data?.message || "Could not unarchive task.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteSubTask = async ({ taskId, subTaskId }) => {
    try {
      await deleteSubTask({
        taskId,
        subTaskId,
      }).unwrap();

      refetchTasks();
    } catch (error) {
      toast({
        title: "Delete failed",
        description: error?.data?.message || "Could not delete subtask.",
        variant: "destructive",
      });
    }
  };

  const handleChangePriority = async (task: any, newPriority: string) => {
    if (!selectedList?._id) {
      toast({
        title: "Cannot update priority",
        description: "No list selected.",
        variant: "destructive",
      });
      return;
    }

    try {
      await updateTask({
        listId: selectedList._id,
        id: task._id,
        data: { priority: newPriority },
      }).unwrap();

      toast({
        title: "Priority updated",
        description: `Task priority changed to "${newPriority}"`,
      });
    } catch (error: any) {
      toast({
        title: "Update failed",
        description: error?.data?.message || "Could not update priority.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleChangeStatus = async (task, newStatus) => {
    if (!selectedList?._id) {
      toast({
        title: "Cannot update status",
        description: "No list selected.",
        variant: "destructive",
      });
      return;
    }

    try {
      await updateTask({
        listId: selectedList._id,
        id: task._id,
        data: { status: newStatus },
      }).unwrap();

      toast({
        title: "Status updated",
        description: `Task status changed to "${newStatus.replace("_", " ")}"`,
      });
    } catch (error) {
      toast({
        title: "Update failed",
        description: error?.data?.message || "Could not update status.",
        variant: "destructive",
      });
      throw error;
    }
  };

  return {
    handleDeleteTask,
    handleDeleteSubTask,
    handleArchiveTask,
    handleUnarchiveTask,
    handleChangePriority,
    handleChangeStatus,
  };
};
