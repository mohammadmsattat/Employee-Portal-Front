import { createApi } from "@reduxjs/toolkit/query/react";
import { globalDashboardEndPoint } from "@/Api/GlobalData";
import { baseQueryWithReauth } from "@/rtk/Auth/baseQuery";

export const globalDashboardApi = createApi({
  reducerPath: "globalDashboardApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["GlobalDashboard"],
  endpoints: (builder) => ({
    getGlobalDashboard: builder.query<any, void>({
      query: () => globalDashboardEndPoint,
      providesTags: ["GlobalDashboard"],
    }),
  }),
});

export const { useGetGlobalDashboardQuery } = globalDashboardApi;