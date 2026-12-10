// OvertimeLogsApi.ts
import { overtimeLogsEndPoint } from "@/Api/GlobalData";
import { createApi } from "@reduxjs/toolkit/query/react";

// ================= IMPORT TYPES =================
import {  OvertimeLogsResponse } from "@/rtk/interfaces";
import { baseQueryWithReauth } from "@/rtk/Auth/baseQuery";
import { getCompanyId } from "@/rtk/session";

// ================= CONFIG =================

// ================= API SLICE =================
export const overtimeLogsApi = createApi({
  reducerPath: "overtimeLogsApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["OvertimeLogs"],
  endpoints: (builder) => ({
    // ===== Get my overtime logs =====
    getMyOvertimeLogs: builder.query<OvertimeLogsResponse, { page?: number; limit?: number }>({
      query: ({ page = 1, limit = 20 }) => {
        const params = new URLSearchParams({
          companyId: getCompanyId()!,
          page: page.toString(),
          limit: limit.toString(),
        });
        return `${overtimeLogsEndPoint}/my?${params.toString()}`;
      },
      providesTags: ["OvertimeLogs"],
    }),

  }),
});

// ================= EXPORT HOOKS =================
export const {
  useGetMyOvertimeLogsQuery,
} = overtimeLogsApi;