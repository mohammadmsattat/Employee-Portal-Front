import { createApi } from "@reduxjs/toolkit/query/react";

import { buildTaskUrl, globalDashboardEndPoint, timeTrackingEndPoint } from "@/Api/GlobalData";
import { getCompanyId } from "@/rtk/session";
import { dropSessions, stopTimers, unsavedTimerMs } from "@/hooks/Tasks/DetailsModels/TaskMenuActions/usePersistentTaskTimer";
import { baseQueryWithReauth } from "@/rtk/Auth/baseQuery";
import { askCompletionTime } from "@/components/Tasks/completionTime";
import { timeTrackingApi } from "@/rtk/Tasks/timeTrackingApi";

type GetAllTasksArgs = {
  listId: string;
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  assignedTo?: string;
  due?: string;
  includeArchived?: boolean; // ✅ جديد
  /** "all" returns active and archived tasks together. */
  archived?: "all";
};

type TaskChecklistArgs = {
  listId: string;
  taskId: string;
  itemId: string;
};

export const taskApi = createApi({
  reducerPath: "taskApi",

  baseQuery: baseQueryWithReauth,

  tagTypes: ["Tasks", "GlobalDashboard"],

  endpoints: (builder) => ({
    // People who can be assigned: members of the list, its folder or workspace
    getAssignable: builder.query<any, string>({
      query: (listId) => `${buildTaskUrl(listId)}/assignable`,
      providesTags: ["Tasks"],
    }),

    // Statistics of one workspace or folder (for its managers)
    getOverview: builder.query<any, { scope: "workspace" | "folder"; id: string }>({
      query: ({ scope, id }) => `${globalDashboardEndPoint}/overview?${scope}Id=${id}`,
      providesTags: ["Tasks"],
    }),

    // My tasks from every list, each with where it lives
    getMyBoard: builder.query<any, { archived?: "all" }>({
      query: ({ archived }) =>
        `${globalDashboardEndPoint}/my-board${archived ? "?archived=all" : ""}`,
      providesTags: ["Tasks"],
    }),

    // =====================================
    // GET ALL TASKS
    // GET /api/lists/:listId/tasks
    // =====================================
    getAllTasks: builder.query<any, GetAllTasksArgs>({
      query: ({
        listId,
        page,
        limit,
        status,
        priority,
        assignedTo,
        due,
        includeArchived,
        archived,
      }) => {

        const params = new URLSearchParams();
        if (archived) params.set("archived", archived);

        if (page !== undefined) {
          params.set("page", String(page));
        }

        if (limit !== undefined) {
          params.set("limit", String(limit));
        }

        if (status) {
          params.set("status", status);
        }

        if (priority) {
          params.set("priority", priority);
        }

        if (assignedTo) {
          params.set("assignedTo", assignedTo);
        }

        if (due) {
          params.set("due", due);
        }

        // ✅ Archived filter
        if (includeArchived) {
          params.set("includeArchived", "true");
        }

        const queryString = params.toString();
        const url = buildTaskUrl(listId);

        return queryString ? `${url}?${queryString}` : url;
      },

      providesTags: ["Tasks"],
    }),

    // =====================================
    // GET TASK BY ID
    // GET /api/lists/:listId/tasks/:taskId
    // =====================================
    getTaskById: builder.query<
      any,
      {
        listId: string;
        id: string;
      }
    >({
      query: ({ listId, id }) => `${buildTaskUrl(listId)}/${id}`,

      providesTags: ["Tasks"],
    }),

    // =====================================
    // CREATE TASK
    // POST /api/lists/:listId/tasks
    // =====================================
    createTask: builder.mutation<
      any,
      {
        listId: string;
        data: any;
      }
    >({
      query: ({ listId, data }) => ({
        url: buildTaskUrl(listId),
        method: "POST",
        body: data,
      }),

      invalidatesTags: ["Tasks", "GlobalDashboard"],
    }),

    // =====================================
    // UPDATE TASK
    // PATCH /api/lists/:listId/tasks/:taskId
    // =====================================
    updateTask: builder.mutation<
      any,
      {
        listId: string;
        id: string;
        data: any;
      }
    >({
      // Every screen that completes a task goes through here: when no time is
      // recorded on it yet, ask for it and send the change again with it.
      async queryFn({ listId, id, data }, api, _extra, baseQuery) {
        const send = (body: any) =>
          baseQuery({ url: `${buildTaskUrl(listId)}/${id}`, method: "PATCH", body });

        let result = await send(data);
        const answer = result.error?.data as any;
        if (answer?.code !== "TIME_REQUIRED") return result;

        const ids = [id, ...(answer.subTaskIds || [])];
        const completion = await askCompletionTime(unsavedTimerMs(ids));
        if (!completion) return result;

        if ("useTimer" in completion) {
          // saved one by one, and removed from the timer only once the server has it
          for (const session of stopTimers(ids)) {
            const saved = await baseQuery({
              url: `${timeTrackingEndPoint}?companyId=${getCompanyId()}`,
              method: "POST",
              body: {
                ...(session.entityId === id ? { task: id } : { subTask: session.entityId }),
                from: session.from,
                to: session.to,
                type: "tracked",
              },
            });
            if (saved.error) return saved;
            dropSessions([session]);
          }
          result = await send(data);
        } else {
          // typed hours replace the timer, so the same time isn't saved twice
          const replaced = "hours" in completion ? stopTimers(ids) : [];
          result = await send({ ...data, completion });
          if (!result.error) dropSessions(replaced);
        }

        // new time logs
        api.dispatch(timeTrackingApi.util.invalidateTags(["TimeLogs"]));

        return result;
      },

      invalidatesTags: ["Tasks", "GlobalDashboard"],
    }),

    // =====================================
    // DELETE TASK
    // DELETE /api/lists/:listId/tasks/:taskId
    // =====================================
    deleteTask: builder.mutation<
      any,
      {
        listId: string;
        taskId: string;
      }
    >({
      query: ({ listId, taskId }) => ({
        url: `${buildTaskUrl(listId)}/${taskId}`,
        method: "DELETE",
      }),

      invalidatesTags: ["Tasks", "GlobalDashboard"],
    }),

    // =====================================
    // ARCHIVE TASK
    // PATCH /api/lists/:listId/tasks/:taskId/archive
    // =====================================
    archiveTask: builder.mutation<
      any,
      {
        listId: string;
        taskId: string;
      }
    >({
      query: ({ listId, taskId }) => ({
        url: `${buildTaskUrl(listId)}/${taskId}/archive`,
        method: "PATCH",
      }),

      invalidatesTags: ["Tasks", "GlobalDashboard"],
    }),

    // =====================================
    // UNARCHIVE TASK
    // PATCH /api/lists/:listId/tasks/:taskId/unarchive
    // =====================================
    unarchiveTask: builder.mutation<
      any,
      {
        listId: string;
        taskId: string;
      }
    >({
      query: ({ listId, taskId }) => ({
        url: `${buildTaskUrl(listId)}/${taskId}/unarchive`,
        method: "PATCH",
      }),

      invalidatesTags: ["Tasks", "GlobalDashboard"],
    }),

    // =====================================
    // ADD TASK CHECKLIST ITEM
    // =====================================
    addChecklistItem: builder.mutation<
      any,
      {
        listId: string;
        taskId: string;
        data: {
          title: string;
        };
      }
    >({
      query: ({ listId, taskId, data }) => ({
        url: `${buildTaskUrl(listId)}/${taskId}/checklist`,
        method: "POST",
        body: data,
      }),

      invalidatesTags: ["Tasks", "GlobalDashboard"],
    }),

    // =====================================
    // UPDATE TASK CHECKLIST ITEM
    // =====================================
    updateChecklistItem: builder.mutation<
      any,
      TaskChecklistArgs & {
        data: {
          title?: string;
          isDone?: boolean;
        };
      }
    >({
      query: ({ listId, taskId, itemId, data }) => ({
        url: `${buildTaskUrl(listId)}/${taskId}/checklist/${itemId}`,

        method: "PATCH",
        body: data,
      }),

      invalidatesTags: ["Tasks", "GlobalDashboard"],
    }),

    // =====================================
    // DELETE TASK CHECKLIST ITEM
    // =====================================
    deleteChecklistItem: builder.mutation<any, TaskChecklistArgs>({
      query: ({ listId, taskId, itemId }) => ({
        url: `${buildTaskUrl(listId)}/${taskId}/checklist/${itemId}`,

        method: "DELETE",
      }),

      invalidatesTags: ["Tasks", "GlobalDashboard"],
    }),

    // =====================================
    // TOGGLE TASK CHECKLIST ITEM
    // =====================================
    toggleChecklistItem: builder.mutation<any, TaskChecklistArgs>({
      query: ({ listId, taskId, itemId }) => ({
        url: `${buildTaskUrl(listId)}/${taskId}/checklist/${itemId}/toggle`,

        method: "PATCH",
      }),

      invalidatesTags: ["Tasks", "GlobalDashboard"],
    }),
  }),
});

export const {
  useGetAllTasksQuery,
  useGetAssignableQuery,
  useGetMyBoardQuery,
  useGetOverviewQuery,
  useGetTaskByIdQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useArchiveTaskMutation,
  useUnarchiveTaskMutation,
  useAddChecklistItemMutation,
  useUpdateChecklistItemMutation,
  useDeleteChecklistItemMutation,
  useToggleChecklistItemMutation,
} = taskApi;
