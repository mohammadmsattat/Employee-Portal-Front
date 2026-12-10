import { advanceLogsEndPoint } from "@/Api/GlobalData";
import { createApi } from "@reduxjs/toolkit/query/react";
import { IAdvanceLogsResponse } from "../interfaces";
import { baseQueryWithReauth } from "@/rtk/Auth/baseQuery";

// ================= IMPORT TYPES =================

// ================= CONFIG =================
const companyId = localStorage.getItem("company");

// ================= API SLICE =================
export const advanceLogsApi = createApi({
  reducerPath: "advanceLogsApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["AdvanceLogs"],
  endpoints: (builder) => ({
    // ===== Get my advance logs =====
    getMyAdvanceLogs: builder.query<
      IAdvanceLogsResponse,
      { page?: number; limit?: number }
    >({
      query: ({ page = 1, limit = 20 }) => {
        const params = new URLSearchParams({
          companyId: companyId!,
          page: page.toString(),
          limit: limit.toString(),
        });

        return `${advanceLogsEndPoint}/my?${params.toString()}`;
      },
      providesTags: ["AdvanceLogs"],
    }),
  }),
});

// ================= EXPORT HOOKS =================
export const {
  useGetMyAdvanceLogsQuery,
} = advanceLogsApi;