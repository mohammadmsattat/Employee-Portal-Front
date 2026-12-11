import { createApi } from "@reduxjs/toolkit/query/react";

import { timeTrackingEndPoint } from "@/Api/GlobalData";
import { baseQueryWithReauth } from "@/rtk/Auth/baseQuery";
import { getCompanyId } from "@/rtk/session";

export const timeTrackingApi = createApi({
  reducerPath: "timeTrackingApi",

  baseQuery: baseQueryWithReauth,

  tagTypes: ["TimeLogs"],

  endpoints: (builder) => ({
    /* =========================
       GET ALL TIME LOGS
    ========================= */
    getAllTimeLogs: builder.query<
      any,
      {
        taskId?: string;
        userId?: string;
        page?: number;
        limit?: number;
      }
    >({
      query: ({ taskId, userId, page = 1, limit = 20 }) => {
        const params = new URLSearchParams();

        params.append("companyId", getCompanyId() || "");

        params.append("page", String(page));

        params.append("limit", String(limit));

        if (taskId) {
          params.append("taskId", taskId);
        }

        if (userId) {
          params.append("userId", userId);
        }

        return `${timeTrackingEndPoint}?${params.toString()}`;
      },

      providesTags: ["TimeLogs"],
    }),

    // Time everyone saved on one task (with its subtasks) or one subtask
    getEntityTime: builder.query<any, { taskId?: string; subTaskId?: string }>({
      query: ({ taskId, subTaskId }) =>
        `${timeTrackingEndPoint}/summary?companyId=${getCompanyId()}&${
          subTaskId ? `subTaskId=${subTaskId}` : `taskId=${taskId}`
        }`,
      providesTags: ["TimeLogs"],
    }),

    /* =========================
       GET SINGLE TIME LOG
    ========================= */
    getTimeLogById: builder.query<any, string>({
      query: (id) =>
        `${timeTrackingEndPoint}/${id}?companyId=${getCompanyId()}`,

      providesTags: ["TimeLogs"],
    }),

    /* =========================
       CREATE TIME LOG
    ========================= */
    createTimeLog: builder.mutation<
      any,
      {
        task?: string;
        subTask?: string;
        from: string;
        to: string;
        note?: string;
        type?: "manual" | "tracked";
      }
    >({
      query: (data) => ({
        url: `${timeTrackingEndPoint}?companyId=${getCompanyId()}`,
        method: "POST",
        body: data,
      }),

      invalidatesTags: ["TimeLogs"],
    }),

    /* =========================
       UPDATE TIME LOG
    ========================= */
    updateTimeLog: builder.mutation<
      any,
      {
        id: string;
        data: any;
      }
    >({
      query: ({ id, data }) => ({
        url: `${timeTrackingEndPoint}/${id}?companyId=${getCompanyId()}`,

        method: "PATCH",

        body: data,
      }),

      invalidatesTags: ["TimeLogs"],
    }),

    /* =========================
       DELETE TIME LOG
    ========================= */
    deleteTimeLog: builder.mutation<any, string>({
      query: (id) => ({
        url: `${timeTrackingEndPoint}/${id}?companyId=${getCompanyId()}`,

        method: "DELETE",
      }),

      invalidatesTags: ["TimeLogs"],
    }),
  }),
});

export const {
  useGetAllTimeLogsQuery,
  useGetEntityTimeQuery,
  useGetTimeLogByIdQuery,
  useCreateTimeLogMutation,
  useUpdateTimeLogMutation,
  useDeleteTimeLogMutation,
} = timeTrackingApi;
