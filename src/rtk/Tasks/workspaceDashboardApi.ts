import { createApi } from "@reduxjs/toolkit/query/react";
import { buildWorkspaceDashboardUrl } from "@/Api/GlobalData";
import { baseQueryWithReauth } from "@/rtk/Auth/baseQuery";

export const workspaceDashboardApi = createApi({
  reducerPath: "workspaceDashboardApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["WorkspaceDashboard"],
  endpoints: (builder) => ({
    getDashboard: builder.query<any, string>({
      query: (workspaceId) => buildWorkspaceDashboardUrl(workspaceId),
      providesTags: ["WorkspaceDashboard"],
    }),
  }),
});

export const { useGetDashboardQuery } = workspaceDashboardApi;
