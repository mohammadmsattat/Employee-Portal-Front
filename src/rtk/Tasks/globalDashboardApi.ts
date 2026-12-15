import { createApi } from "@reduxjs/toolkit/query/react";
import { globalDashboardEndPoint } from "@/Api/GlobalData";
import { baseQueryWithReauth } from "@/rtk/Auth/baseQuery";

export type MyTask = {
  _id: string;
  title: string;
  startDate?: string;
  dueDate?: string;
  workspace?: { name?: string };
};

export type MyTasks = {
  total: number;
  overdue: number;
  tasks: MyTask[];
};

export const globalDashboardApi = createApi({
  reducerPath: "globalDashboardApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["GlobalDashboard"],
  endpoints: (builder) => ({
    getGlobalDashboard: builder.query<any, void>({
      query: () => globalDashboardEndPoint,
      providesTags: ["GlobalDashboard"],
    }),
    getMyTasks: builder.query<{ data: MyTasks }, void>({
      query: () => `${globalDashboardEndPoint}/my-tasks`,
      providesTags: ["GlobalDashboard"],
    }),
  }),
});

export const { useGetGlobalDashboardQuery, useGetMyTasksQuery } = globalDashboardApi;