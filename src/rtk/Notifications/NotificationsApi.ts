import { createApi } from "@reduxjs/toolkit/query/react";
import { notificationsEndPoint } from "@/Api/GlobalData";
import { Notification, NotificationsResponse } from "../interfaces";
import { baseQueryWithReauth } from "@/rtk/Auth/baseQuery";
import { getCompanyId } from "@/rtk/session";

export const NotificationsApi = createApi({
  reducerPath: "notificationsApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Notifications"],
  endpoints: (builder) => ({
    getMyNotifications: builder.query<
      NotificationsResponse,
      { page?: number; limit?: number }
    >({
      query: ({ page = 1, limit = 20 }) => {
        const companyId = getCompanyId();
        const params = new URLSearchParams({
          page: page.toString(),
          limit: limit.toString(),
          companyId: companyId || "",
        });
        return `${notificationsEndPoint}?${params.toString()}`;
      },
      providesTags: ["Notifications"],
    }),
    getUnreadCount: builder.query<{ count: number }, void>({
      query: () => {
        const companyId = getCompanyId();
        return `${notificationsEndPoint}/unread-count?companyId=${companyId || ""}`;
      },
      providesTags: ["Notifications"],
    }),
    markAsRead: builder.mutation<Notification, string>({
      query: (id) => {
        const companyId = getCompanyId();
        return {
          url: `${notificationsEndPoint}/${id}/read?companyId=${companyId || ""}`,
          method: "PATCH",
        };
      },
      invalidatesTags: ["Notifications"],
    }),
    markAllAsRead: builder.mutation<{ modifiedCount: number }, void>({
      query: () => {
        const companyId = getCompanyId();
        return {
          url: `${notificationsEndPoint}/read-all?companyId=${companyId || ""}`,
          method: "PATCH",
        };
      },
      invalidatesTags: ["Notifications"],
    }),
  }),
});

export const {
  useGetMyNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkAsReadMutation,
  useMarkAllAsReadMutation,
} = NotificationsApi;