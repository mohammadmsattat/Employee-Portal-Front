import { createApi } from "@reduxjs/toolkit/query/react";
import { commentEndPoint } from "@/Api/GlobalData";
import { baseQueryWithReauth } from "@/rtk/Auth/baseQuery";
import { getCompanyId } from "@/rtk/session";

export const commentApi = createApi({
  reducerPath: "commentApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Comments"],

  endpoints: (builder) => ({
    getComments: builder.query<any, { taskId?: string; subTaskId?: string }>({
      query: ({ taskId, subTaskId }) => {
        const params = new URLSearchParams();

        if (taskId) params.append("taskId", taskId);
        if (subTaskId) params.append("subTaskId", subTaskId);

        return `${commentEndPoint}?companyId=${getCompanyId()}&${params.toString()}`;
      },
      providesTags: ["Comments"],
    }),

    createComment: builder.mutation<any, any>({
      query: (data) => ({
        url: `${commentEndPoint}?companyId=${getCompanyId()}`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Comments"],
    }),

    updateComment: builder.mutation<any, { id: string; data: any }>({
      query: ({ id, data }) => ({
        url: `${commentEndPoint}/${id}?companyId=${getCompanyId()}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["Comments"],
    }),

    deleteComment: builder.mutation<any, string>({
      query: (id) => ({
        url: `${commentEndPoint}/${id}?companyId=${getCompanyId()}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Comments"],
    }),
  }),
});

export const {
  useGetCommentsQuery,
  useCreateCommentMutation,
  useUpdateCommentMutation,
  useDeleteCommentMutation,
} = commentApi;