import { useEffect, useMemo, useState } from "react";

import { useGetAllLeavesQuery } from "@/rtk/leaves/LeavesApi";
import { useGetMyLeaveLogsQuery } from "@/rtk/leaves/LeaveLogsApi";
import { useGetApprovalRequestsQuery, useGetMyLeaveRequestsQuery } from "@/rtk/leaves/leaveRequestsApi";
import { useGetMyAdvanceRequestsQuery, useGetMyApprovalRequestsQuery } from "@/rtk/Advance/advanceRequestApi";
import {
  useGetMyApprovalOvertimeRequestsQuery,
  useGetMyOvertimeRequestsQuery,
} from "@/rtk/Overtime/overtimeRequestsApi";
import { useGetMyTasksQuery } from "@/rtk/Tasks/globalDashboardApi";

import { IUser } from "@/interfaces";
import { calculateLeaveBalances } from "@/lib/leaveBalance";
import baseURL from "@/Api/GlobalData";
import { startSession } from "@/rtk/session";

const ERP_ORIGINS = [
  "https://sy.smartinb.ai",
  // local dashboard, in development only
  ...(import.meta.env.DEV ? ["http://localhost:3000", "http://localhost:5173"] : []),
];

export type RequestKind = "leave" | "overtime" | "advance";

export type HomeRequest = {
  id: string;
  kind: RequestKind;
  status: string;
  createdAt: string;
  /** Who asked, for requests waiting on this user. */
  person?: string;
  personImage?: string;
  days?: string | number;
  hours?: number;
  amount?: number;
};

const toRequests = (kind: RequestKind, list: any[] = []): HomeRequest[] =>
  list.map((item) => ({
    id: item._id,
    kind,
    status: item.status,
    createdAt: item.createdAt,
    person: item.userId?.fullName,
    personImage: item.userId?.profileImage,
    days: item.days,
    hours: item.hours,
    amount: item.amount,
  }));

const newestFirst = (a: HomeRequest, b: HomeRequest) => b.createdAt.localeCompare(a.createdAt);

const fresh = { refetchOnMountOrArgChange: true, refetchOnFocus: true };

export const useHome = () => {
  const [user, setUser] = useState<IUser | null>(() => JSON.parse(localStorage.getItem("user") || "null"));

  const leavePolicyId = useMemo(() => {
    const group = JSON.parse(localStorage.getItem("group") || "null");

    return (
      group?.leavePolicy?._id ||
      group?.leavePolicy ||
      group?.policiesSnapshot?.leavePolicy?._id ||
      group?.policiesSnapshot?.leavePolicy ||
      user?.groupId?.leavePolicy?._id ||
      user?.groupId?.leavePolicy ||
      user?.payrollGroupId?.policiesSnapshot?.leavePolicy?._id ||
      user?.payrollGroupId?.policiesSnapshot?.leavePolicy ||
      ""
    );
  }, [user]);

  // ===== Leave balances =====
  const { data: leaveTypes } = useGetAllLeavesQuery(
    { page: 1, limit: 100, policyId: leavePolicyId },
    { skip: !leavePolicyId, ...fresh },
  );
  const { data: leaveLogs } = useGetMyLeaveLogsQuery({ page: 1, limit: 200 }, fresh);

  const leaveBalances = useMemo(
    () => (leaveTypes?.data && leaveLogs?.data ? calculateLeaveBalances(leaveTypes.data, leaveLogs.data) : []),
    [leaveTypes, leaveLogs],
  );

  // ===== My latest requests, with their answers =====
  const latest = { page: 1, limit: 5 };
  const { data: myLeaves } = useGetMyLeaveRequestsQuery(latest, fresh);
  const { data: myOvertime } = useGetMyOvertimeRequestsQuery(latest, fresh);
  const { data: myAdvances } = useGetMyAdvanceRequestsQuery(latest, fresh);

  const myRequests = [
    ...toRequests("leave", myLeaves?.data),
    ...toRequests("overtime", myOvertime?.data),
    ...toRequests("advance", myAdvances?.data),
  ]
    .sort(newestFirst)
    .slice(0, 5);

  // ===== Waiting for my approval (empty for non-managers) =====
  const waiting = { page: 1, limit: 4, status: "pending" };
  const { data: leaveApprovals } = useGetApprovalRequestsQuery(waiting, fresh);
  const { data: overtimeApprovals } = useGetMyApprovalOvertimeRequestsQuery(waiting, fresh);
  const { data: advanceApprovals } = useGetMyApprovalRequestsQuery(waiting, fresh);

  const approvalSources = [
    { kind: "leave" as const, response: leaveApprovals },
    { kind: "overtime" as const, response: overtimeApprovals },
    { kind: "advance" as const, response: advanceApprovals },
  ];
  const approvals = approvalSources
    .flatMap(({ kind, response }) => toRequests(kind, response?.data))
    .sort(newestFirst)
    .slice(0, 4);
  const approvalsCount = approvalSources.reduce(
    (total, { response }: any) => total + (response?.totalItems ?? response?.data?.length ?? 0),
    0,
  );

  const { data: tasksResponse, isError: tasksFailed } = useGetMyTasksQuery(undefined, fresh);

  // ===== Sign-in handed over by the ERP dashboard =====
  useEffect(() => {
    const handler = async (event: MessageEvent) => {
      // Only the ERP dashboard may sign a user in this way
      if (!ERP_ORIGINS.includes(event.origin)) return;
      if (event.data?.type !== "STAFF_LOGIN_TOKEN") return;

      const { token, user: staff } = event.data;

      // Swap the token for the session cookie
      const res = await fetch(`${baseURL}/api/hrauth/session`, {
        method: "POST",
        credentials: "include",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;

      startSession(staff, token);
      setUser(staff);
    };

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  return {
    user,
    leaveBalances,
    myRequests,
    pendingCount: myRequests.filter((request) => request.status === "pending").length,
    approvals,
    approvalsCount,
    myTasks: tasksResponse?.data,
    tasksFailed,
  };
};
