// Delete, archive and quick edits. Each task may live in a different list.
import { useTranslation } from "react-i18next";
import {
  useDeleteTaskMutation,
  useUpdateTaskMutation,
  useArchiveTaskMutation,
  useUnarchiveTaskMutation,
} from "@/rtk/Tasks/tasksApi";
import { useDeleteSubTaskMutation } from "@/rtk/Tasks/subTasksApi";
import { useToast } from "@/hooks/use-toast";

export const useTaskActions = (listIdOf: (task: any) => string | undefined, refetch: () => unknown) => {
  const { t } = useTranslation();
  const { toast } = useToast();

  const [deleteTask] = useDeleteTaskMutation();
  const [deleteSubTask] = useDeleteSubTaskMutation();
  const [updateTask] = useUpdateTaskMutation();
  const [archiveTask] = useArchiveTaskMutation();
  const [unarchiveTask] = useUnarchiveTaskMutation();

  const run = async (request: () => Promise<unknown>) => {
    try {
      await request();
      await refetch();
    } catch (error: any) {
      toast({
        title: t("tasks.actionFailed"),
        description: error?.data?.message,
        variant: "destructive",
      });
    }
  };

  const update = (task: any, data: Record<string, unknown>) =>
    run(() => updateTask({ listId: listIdOf(task)!, id: task._id, data }).unwrap());

  return {
    changeStatus: (task: any, status: string) => update(task, { status }),
    changePriority: (task: any, priority: string) => update(task, { priority }),
    remove: (task: any) => run(() => deleteTask({ listId: listIdOf(task)!, taskId: task._id }).unwrap()),
    archive: (task: any) => run(() => archiveTask({ listId: listIdOf(task)!, taskId: task._id }).unwrap()),
    unarchive: (task: any) => run(() => unarchiveTask({ listId: listIdOf(task)!, taskId: task._id }).unwrap()),
    removeSubTask: (taskId: string, subTaskId: string) =>
      run(() => deleteSubTask({ taskId, subTaskId }).unwrap()),
  };
};
