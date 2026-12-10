import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

import baseURL, {
  myProjectsEndPoint,
  buildProjectUrl,
  buildProjectStageUrl,
  buildMyProjectExecutionUrl,
  buildMyStageExecutionUrl,
  buildMyProjectEmployeesExecutionUrl,
} from "@/Api/GlobalData";

import type {
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query";

import type {
  PortalProject,
  ProjectStage,
} from "@/components/CRM/ProjectExecution";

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

  const url = typeof args === "string" ? args : args.url;

  // انتهاء جلسة الموظف يتم التعامل معه من مسار الموظفين.
  // رفض Staff Token من مسار ERP لا يعني بالضرورة انتهاء الجلسة.

  if (
    result.error?.status === 401 &&
    url === myProjectsEndPoint &&
    typeof window !== "undefined"
  ) {
    window.dispatchEvent(new Event("session-expired"));
  }

  return result;
};

// ======================================================
// TYPES
// ======================================================

export type ProjectStatus =
  | "new"
  | "planning"
  | "in_progress"
  | "waiting_client"
  | "waiting_external"
  | "final_review"
  | "delivered"
  | "closed"
  | "cancelled";

export type ProjectStageStatus =
  | "not_started"
  | "in_progress"
  | "completed"
  | "skipped";

export type ProjectClientStatus =
  | "new"
  | "in_progress"
  | "waiting_you"
  | "delivered"
  | "closed";

// ======================================================
// RESPONSES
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

type StageResponse = {
  status: string;
  data: ProjectStage;
};

// ======================================================
// EXECUTION MONITORING TYPES
// ======================================================

export type ExecutionStatus =
  | "within_deadline"
  | "due_today"
  | "overdue"
  | "completed_on_time"
  | "completed_late"
  | "completed_unknown"
  | "unscheduled"
  | "unknown"
  | "excluded";

export type ExecutionDateSource =
  | "stored"
  | "activity_log"
  | "estimated"
  | "unavailable";

// ======================================================
// EXECUTION TIME
// ======================================================

export interface ExecutionTime {
  plannedStartDate: string | null;
  actualStartDate: string | null;
  scheduleStartDate: string | null;

  dueDate: string | null;
  effectiveDueDate: string | null;
  completedAt: string | null;

  expectedDurationDays: number | null;
  maxDurationDays: number | null;

  plannedDurationDays: number | null;
  actualDurationDays: number | null;
  elapsedDurationDays: number | null;
  scheduleElapsedDays: number | null;

  remainingDays: number | null;
  overdueDays: number | null;
  startDelayDays: number | null;

  timeConsumptionPercentage: number | null;

  expectedDurationExceeded: boolean | null;
  maxDurationExceeded: boolean | null;

  expectedDurationVarianceDays: number | null;

  executionStatus: ExecutionStatus;

  dateSources: {
    actualStartDate: ExecutionDateSource;
    completedAt: ExecutionDateSource;
    effectiveDueDate: ExecutionDateSource;
  };
}

// ======================================================
// EXECUTION EMPLOYEE
// ======================================================

export interface ExecutionEmployee {
  _id: string;

  fullName?: string;
  email?: string;
  profileImage?: string;

  isActive?: boolean;

  department?: string | null;
  position?: string | null;
}

// ======================================================
// TASK STATISTICS
// ======================================================

export interface ExecutionTaskStatistics {
  totalCount: number;
  eligibleCount: number;

  completedCount: number;
  remainingCount: number;

  excludedCount: number;
  archivedCount: number;
  cancelledCount: number;

  overdueCount: number;

  completedOnTimeCount: number;
  completedLateCount: number;
  completedUnknownCount: number;

  onTimeCompletionRate: number | null;

  averageActualDurationDays: number | null;
  averageDelayDays: number | null;
}

// ======================================================
// EXECUTION HISTORY
// ======================================================

export interface ExecutionHistory {
  firstStartedAt: string | null;
  firstCompletedAt: string | null;
  lastCompletedAt: string | null;

  reopenedCount: number;

  lastRecordedStatus: string | null;
  recordedEventsCount: number;

  events: {
    status: string;
    timestamp: string;
  }[];
}

// ======================================================
// TASK & SUBTASK EXECUTION
// ======================================================

export interface ExecutionTask {
  _id: string;

  entityType: "task" | "subtask";

  projectId: string;
  stageId: string;
  parentTaskId: string | null;

  title: string;
  status: string;
  priority: string;

  lifecycle: "open" | "completed" | "excluded";

  isArchived: boolean;
  archivedAt: string | null;

  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;

  assignedEmployees: ExecutionEmployee[];

  progress: number | null;

  time: ExecutionTime;
  history: ExecutionHistory;

  subTasks?: ExecutionTask[];
}

// ======================================================
// PROJECT EXECUTION
// ======================================================

export interface ExecutionProject {
  _id: string;

  title: string;
  number?: string;
  description?: string;

  status: string;
  clientStatus: string;

  manager: ExecutionEmployee | null;

  progress: number | null;

  lifecycle: "open" | "completed" | "excluded";

  startDate: string | null;
  dueDate: string | null;

  actualDeliveryDate: string | null;
  closedAt: string | null;

  time: ExecutionTime;

  scheduleVariance: number | null;
}

// ======================================================
// STAGE EXECUTION
// ======================================================

export interface ExecutionStage {
  _id: string;
  projectId: string;

  name: string;
  key?: string;
  description?: string;

  order: number;
  status: string;

  lifecycle: "open" | "completed" | "excluded";

  externalListId?: string | null;

  expectedDuration: number | null;
  maxDurationDays: number | null;

  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;

  time: ExecutionTime;

  progress: number | null;

  transitionGapDays: number | null;

  taskAccess: boolean;

  taskStatistics: ExecutionTaskStatistics | null;
  subTaskStatistics: ExecutionTaskStatistics | null;

  employeesCount: number | null;
}

// ======================================================
// EXECUTION SCOPE
// ======================================================

export interface ExecutionScope {
  totalStagesCount: number;
  visibleStagesCount: number;

  isPartial: boolean;

  taskDataScope: "unavailable" | "partial" | "all_stage_lists";
}

// ======================================================
// PROJECT EXECUTION SUMMARY
// ======================================================

export interface ExecutionSummary {
  stages: {
    totalCount: number;
    eligibleCount: number;
    completedCount: number;
    inProgressCount: number;
    notStartedCount: number;
    skippedCount: number;
    overdueCount: number;
    completedLateCount: number;
  };

  tasks: ExecutionTaskStatistics | null;

  subTasks: ExecutionTaskStatistics | null;

  employeesCount: number | null;
}

// ======================================================
// EXECUTION PAGINATION
// ======================================================

export interface ExecutionPagination<T> {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;

  data: T[];
}

// ======================================================
// PROJECT EXECUTION DETAILS
// ======================================================

export interface ProjectExecutionDetails {
  calculatedAt: string;

  project: ExecutionProject;

  summary: ExecutionSummary;

  scope: ExecutionScope;

  stages: ExecutionStage[];
}

// ======================================================
// STAGE EXECUTION DETAILS
// ======================================================

export interface StageExecutionDetails {
  calculatedAt: string;

  project: ExecutionProject;

  stage: ExecutionStage;

  employees: ExecutionEmployee[];

  tasks: ExecutionPagination<ExecutionTask>;
}

// ======================================================
// EMPLOYEE EXECUTION DETAILS
// ======================================================

export interface EmployeeExecution {
  employee: ExecutionEmployee;

  assignedStagesCount: number;

  stages: {
    _id: string;
    name: string | null;
  }[];

  tasks: ExecutionTaskStatistics;

  subTasks: ExecutionTaskStatistics;

  assignedTaskIds: string[];

  assignedSubTaskIds: string[];
}

export interface EmployeesExecutionDetails {
  calculatedAt: string;

  project: {
    _id: string;
    title: string;
    number?: string;
    status: string;
  };

  scope: ExecutionScope;

  employeesCount: number | null;

  employees: ExecutionPagination<EmployeeExecution>;
}

// ======================================================
// EXECUTION MONITORING RESPONSES
// ======================================================

type ProjectExecutionResponse = {
  status: string;
  data: ProjectExecutionDetails;
};

type StageExecutionResponse = {
  status: string;
  data: StageExecutionDetails;
};

type EmployeesExecutionResponse = {
  status: string;
  data: EmployeesExecutionDetails;
};

// ======================================================
// EXECUTION MONITORING INPUTS
// ======================================================

type StageExecutionInput = {
  projectId: string;
  stageId: string;

  page?: number;
  limit?: number;
};

type EmployeesExecutionInput = {
  projectId: string;

  page?: number;
  limit?: number;
};

// ======================================================
// MUTATION INPUTS
// ======================================================

type StatusInput = {
  projectId: string;
  status: string;

  // موجود للتوافق مع المكونات القديمة فقط.
  // لن يتم إرساله إلى الباك.

  previousStatus?: string;
};

type StageStatusInput = {
  projectId: string;
  stageId: string;

  status: ProjectStageStatus;

  startDate?: string | null;
  dueDate?: string | null;

  // للتوافق مع الاستدعاءات القديمة فقط.

  previousStatus?: string;
};

// ======================================================
// URL HELPERS
// ======================================================

const projectPath = (projectId: string) => buildProjectUrl(projectId);

const projectStagePath = (projectId: string, stageId: string) =>
  buildProjectStageUrl(projectId, stageId);

// ======================================================
// CACHE TAGS
// ======================================================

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
    //
    // GET /api/crm/projects/my-projects
    // ==================================================

    getMyProjects: builder.query<ProjectsResponse, void>({
      query: () => myProjectsEndPoint,

      providesTags: (result) => [
        {
          type: "MyProjects" as const,
          id: "LIST",
        },

        ...(result?.data || []).map((project) => ({
          type: "MyProjects" as const,
          id: project._id,
        })),
      ],
    }),

    // ==================================================
    // GET SINGLE MY PROJECT
    // ==================================================

    getMyProject: builder.query<ProjectResponse, string>({
      async queryFn(projectId, _api, _extraOptions, fetchWithBQ) {
        const result = await fetchWithBQ(myProjectsEndPoint);

        if (result.error) {
          return {
            error: result.error,
          };
        }

        const response = result.data as ProjectsResponse;

        if (!Array.isArray(response?.data)) {
          return {
            error: {
              status: "CUSTOM_ERROR",
              error: "Invalid projects response.",
            },
          };
        }

        const project = response.data.find((item) => item._id === projectId);

        if (!project) {
          return {
            error: {
              status: 404,

              data: {
                message: "Project not found or access denied.",
              },
            },
          };
        }

        return {
          data: {
            status: "success",
            data: project,
          },
        };
      },

      providesTags: (_result, _error, id) => [
        {
          type: "MyProjects",
          id,
        },
      ],
    }),

    // ==================================================
    // UPDATE PROJECT STATUS
    //
    // PUT /api/crm/projects/:id
    // ==================================================

    updateMyProjectStatus: builder.mutation<ProjectResponse, StatusInput>({
      query: ({ projectId, status }) => ({
        url: projectPath(projectId),

        method: "PUT",

        body: {
          status,
        },
      }),

      invalidatesTags: (_result, _error, { projectId }) => tags(projectId),
    }),

    // ==================================================
    // UPDATE PROJECT STAGE STATUS
    //
    // PUT /api/crm/project-stages/:projectId/stages/:id
    // ==================================================

    updateMyProjectStageStatus: builder.mutation<
      StageResponse,
      StageStatusInput
    >({
      query: ({ projectId, stageId, status, startDate, dueDate }) => {
        const body: {
          status: ProjectStageStatus;
          startDate?: string | null;
          dueDate?: string | null;
        } = {
          status,
        };

        // إرسال الحقول فقط عند تحديدها.

        if (startDate !== undefined) {
          body.startDate = startDate;
        }

        if (dueDate !== undefined) {
          body.dueDate = dueDate;
        }

        return {
          url: projectStagePath(projectId, stageId),

          method: "PUT",

          body,
        };
      },

      invalidatesTags: (_result, _error, { projectId }) => tags(projectId),
    }),

    // ==================================================
    // GET PROJECT EXECUTION MONITORING
    //
    // GET /api/crm/project-execution/my-projects/:projectId
    // ==================================================

    getProjectExecutionDetails: builder.query<ProjectExecutionResponse, string>(
      {
        query: (projectId) => ({
          url: buildMyProjectExecutionUrl(projectId),

          method: "GET",
        }),

        providesTags: (_result, _error, projectId) => [
          {
            type: "MyProjects" as const,
            id: projectId,
          },
        ],
      },
    ),

    // ==================================================
    // GET STAGE EXECUTION MONITORING
    // ==================================================

    getStageExecutionDetails: builder.query<
      StageExecutionResponse,
      StageExecutionInput
    >({
      query: ({ projectId, stageId, page = 1, limit = 20 }) => ({
        url: buildMyStageExecutionUrl(projectId, stageId),

        method: "GET",

        params: {
          page,
          limit,
        },
      }),

      providesTags: (_result, _error, { projectId }) => [
        {
          type: "MyProjects" as const,
          id: projectId,
        },
      ],
    }),

    // ==================================================
    // GET EMPLOYEES EXECUTION MONITORING
    // ==================================================

    getProjectEmployeesExecution: builder.query<
      EmployeesExecutionResponse,
      EmployeesExecutionInput
    >({
      query: ({ projectId, page = 1, limit = 20 }) => ({
        url: buildMyProjectEmployeesExecutionUrl(projectId),

        method: "GET",

        params: {
          page,
          limit,
        },
      }),

      providesTags: (_result, _error, { projectId }) => [
        {
          type: "MyProjects" as const,
          id: projectId,
        },
      ],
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

  // Execution Monitoring

  useGetProjectExecutionDetailsQuery,
  useGetStageExecutionDetailsQuery,
  useGetProjectEmployeesExecutionQuery,
} = projectsApi;
