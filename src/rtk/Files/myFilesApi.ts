import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithReauth } from "@/rtk/Auth/baseQuery";

export type FileState = "valid" | "expiring" | "expired" | "missing" | "none";

export type MyFile = {
  _id: string;
  originalName: string;
  mimeType: string;
  size: number;
  expiryDate: string | null;
  uploadedAt: string;
  url: string;
};

/** One kind of file that applies to the employee, with his current file and the older ones. */
export type MyFileKind = {
  fileTypeId: string;
  name: string;
  required: boolean;
  hasExpiry: boolean;
  state: FileState;
  file: MyFile | null;
  history: MyFile[];
};

export const myFilesApi = createApi({
  reducerPath: "myFilesApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["MyFiles"],
  endpoints: (builder) => ({
    getMyFiles: builder.query<{ data: MyFileKind[] }, void>({
      query: () => "/api/my-files",
      providesTags: ["MyFiles"],
    }),
    // always an add: the older files stay
    addMyFile: builder.mutation<{ data: MyFileKind[] }, FormData>({
      query: (body) => ({ url: "/api/my-files", method: "POST", body }),
      invalidatesTags: ["MyFiles"],
    }),
  }),
});

export const { useGetMyFilesQuery, useAddMyFileMutation } = myFilesApi;
