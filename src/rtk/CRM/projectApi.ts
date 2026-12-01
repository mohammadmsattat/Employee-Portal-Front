import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

import baseURL, { myProjectsEndPoint } from "@/Api/GlobalData";

import type {
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query";

import type { PortalProject } from "@/components/CRM/ProjectExecution";

// ======================================================
// BASE QUERY
// ======================================================

const rawBaseQuery = fetchBaseQuery({
  baseUrl: baseURL,

  prepareHeaders: (headers) => {
    const token =
      localStorage.getItem("staffToken") || localStorage.getItem("token");

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return headers;
  },
});

const baseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);

  if (result.error?.status === 401) {
    window.dispatchEvent(new Event("session-expired"));
  }

  return result;
};

// ======================================================
// TYPES
// ======================================================

type ProjectsResponse = {
  status: string;
  count: number;
  data: PortalProject[];
};

type ProjectResponse = {
  status: string;
  data: PortalProject;
};

type StatusInput = {
  projectId: string;
  status: string;
  previousStatus: string;
};

type StageStatusInput = StatusInput & {
  stageId: string;
};

// ======================================================
// HELPERS
// ======================================================

const projectPath = (id: string) =>
  `${myProjectsEndPoint}/${encodeURIComponent(id)}`;

const tags = (id: string) => [
  {
    type: "MyProjects" as const,
    id,
  },
  {
    type: "MyProjects" as const,
    id: "LIST",
  },
];

// ======================================================
// API
// ======================================================

export const projectsApi = createApi({
  reducerPath: "projectsApi",

  baseQuery,

  tagTypes: ["MyProjects"],

  endpoints: (builder) => ({
    // ==================================================
    // GET MY PROJECTS
    // ==================================================

    getMyProjects: builder.query<ProjectsResponse, void>({
      query: () => myProjectsEndPoint,

      providesTags: (result) => [
        {
          type: "MyProjects",
          id: "LIST",
        },

        ...(result?.data || []).map((project) => ({
          type: "MyProjects" as const,
          id: project._id,
        })),
      ],
    }),

    // ==================================================
    // GET SINGLE PROJECT
    // ==================================================

    getMyProject: builder.query<ProjectResponse, string>({
      query: projectPath,

      providesTags: (_result, _error, id) => [
        {
          type: "MyProjects",
          id,
        },
      ],
    }),

    // ==================================================
    // UPDATE PROJECT STATUS
    // ==================================================

    updateMyProjectStatus: builder.mutation<unknown, StatusInput>({
      query: ({ projectId, ...body }) => ({
        url: `${projectPath(projectId)}/status`,
        method: "PATCH",
        body,
      }),

      invalidatesTags: (_result, error, { projectId }) =>
        !error || error.status === 409 ? tags(projectId) : [],
    }),

    // ==================================================
    // UPDATE PROJECT STAGE STATUS
    // ==================================================

    updateMyProjectStageStatus: builder.mutation<unknown, StageStatusInput>({
      query: ({ projectId, stageId, ...body }) => ({
        url: `${projectPath(projectId)}/stages/${encodeURIComponent(stageId)}/status`,

        method: "PATCH",

        body,
      }),

      invalidatesTags: (_result, error, { projectId }) =>
        !error || error.status === 409 ? tags(projectId) : [],
    }),
  }),
});

// ======================================================
// EXPORTS
// ======================================================

export const {
  useGetMyProjectsQuery,
  useGetMyProjectQuery,
  useUpdateMyProjectStatusMutation,
  useUpdateMyProjectStageStatusMutation,
} = projectsApi;
