// LeaveLogsApi.ts
import { leavesLogsEndPoint } from "@/Api/GlobalData";
import { createApi } from "@reduxjs/toolkit/query/react";

// ================= IMPORT TYPES =================
import { LeaveLog, LeaveLogsResponse } from "@/rtk/interfaces";
import { baseQueryWithReauth } from "@/rtk/Auth/baseQuery";
import { getCompanyId } from "@/rtk/session";

// ================= CONFIG =================

// ================= API SLICE =================
export const leaveLogsApi = createApi({
  reducerPath: "leaveLogsApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["LeaveLogs"],
  endpoints: (builder) => ({
    // ===== Get my leave logs =====
    getMyLeaveLogs: builder.query<LeaveLogsResponse, { page?: number; limit?: number }>({
      query: ({ page = 1, limit = 20 }) => {
        const params = new URLSearchParams({
          companyId: getCompanyId()!,
          page: page.toString(),
          limit: limit.toString(),
        });
        return `${leavesLogsEndPoint}/my?${params.toString()}`;
      },
      providesTags: ["LeaveLogs"],
    }),

  }),
});

// ================= EXPORT HOOKS =================
export const {
  useGetMyLeaveLogsQuery,
} = leaveLogsApi;
