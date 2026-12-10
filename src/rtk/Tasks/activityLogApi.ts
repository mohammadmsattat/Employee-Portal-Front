import { createApi } from "@reduxjs/toolkit/query/react";
import { buildTaskUrl } from "@/Api/GlobalData";
import { baseQueryWithReauth } from "@/rtk/Auth/baseQuery";

export const activityLogApi = createApi({
  reducerPath: "activityLogApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["ActivityLogs"],
  endpoints: (builder) => ({
    getTaskActivity: builder.query<any, { listId: string; taskId: string }>({
      query: ({ listId, taskId }) => {
        return `${buildTaskUrl(listId)}/${taskId}/activity`;
      },
      providesTags: (result, error, { taskId }) => [
        { type: "ActivityLogs", id: taskId },
      ],
    }),
  }),
});

export const { useGetTaskActivityQuery } = activityLogApi;
