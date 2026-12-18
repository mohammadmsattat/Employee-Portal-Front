// Leave, overtime and advance requests in one shape: mine, and the ones I approve.
import { useMemo } from "react";
import {
  useChangeLeaveRequestStatusMutation,
  useGetApprovalRequestsQuery,
  useGetMyLeaveRequestsQuery,
} from "@/rtk/leaves/leaveRequestsApi";
import {
  useChangeOvertimeRequestStatusMutation,
  useGetMyApprovalOvertimeRequestsQuery,
  useGetMyOvertimeRequestsQuery,
} from "@/rtk/Overtime/overtimeRequestsApi";
import {
  useGetMyAdvanceRequestsQuery,
  useGetMyApprovalRequestsQuery,
  useHandleAdvanceStatusMutation,
} from "@/rtk/Advance/advanceRequestApi";
import { useGetAllLeavesQuery } from "@/rtk/leaves/LeavesApi";
import { useGetMyLeaveLogsQuery } from "@/rtk/leaves/LeaveLogsApi";
import { calculateLeaveBalances } from "@/lib/leaveBalance";

export type RequestKind = "leave" | "overtime" | "advance";

export type ApprovalStep = {
  number: number;
  status: string;
  name?: string;
  image?: string;
  comment?: string;
  /** HR decided this step in place of the approver. */
  byHr?: boolean;
  current: boolean;
};

export type RequestItem = {
  id: string;
  kind: RequestKind;
  status: string;
  createdAt: string;
  typeKey: string;
  /** Who asked (shown to approvers). */
  person?: string;
  personImage?: string;
  /** Waiting for this user's answer. */
  canAct: boolean;
  /** Leave days fall in a pay period that is already closed (shown to approvers). */
  inClosedPeriod?: boolean;
  from?: string;
  to?: string;
  days?: number;
  hours?: number;
  amount?: number;
  installments?: number;
  reason?: string;
  rejectionReason?: string;
  attachment?: string;
  steps: ApprovalStep[];
};

const idOf = (value: any) => String(value?._id ?? value ?? "");

const toItem = (kind: RequestKind, raw: any, userId: string): RequestItem => {
  const approval = raw.approval ?? {};
  const type = kind === "leave" ? raw.leaveType : kind === "overtime" ? raw.overtimeTypeId : raw.advanceTypeId;

  const steps: ApprovalStep[] = (approval.steps ?? [])
    .filter((step: any) => step.status !== "skipped")
    .map((step: any) => ({
      number: step.stepNumber,
      status: step.status,
      name: step.approverName ?? step.approverId?.fullName,
      image: step.approverId?.profileImage,
      comment: step.comment || undefined,
      byHr: !!step.byHr,
      current: raw.status === "pending" && step.stepNumber === approval.currentStep,
    }));

  return {
    id: raw._id,
    kind,
    status: raw.status,
    createdAt: raw.createdAt,
    typeKey: type?.typeKey ?? "",
    person: raw.userId?.fullName,
    personImage: raw.userId?.profileImage,
    canAct: raw.status === "pending" && idOf(approval.currentApprover) === userId,
    inClosedPeriod: raw.inClosedPeriod === true,
    from: kind === "leave" ? raw.startDate : kind === "overtime" ? raw.startTime : undefined,
    to: kind === "leave" ? raw.endDate : kind === "overtime" ? raw.endTime : undefined,
    days: kind === "leave" ? Number(raw.days) : undefined,
    hours: kind === "overtime" ? Number(raw.hours) : undefined,
    amount: kind === "advance" ? Number(raw.amount) : undefined,
    installments: Number(raw.installments) || undefined,
    reason: raw.reason,
    rejectionReason: raw.rejectionReason || steps.find((step) => step.status === "rejected")?.comment,
    attachment: raw.attachment || undefined,
    steps,
  };
};

const newestFirst = (a: RequestItem, b: RequestItem) => b.createdAt.localeCompare(a.createdAt);

const fresh = { refetchOnMountOrArgChange: true, refetchOnFocus: true };
const all = { page: 1, limit: 100 };

const readStored = (key: string) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
};

export const useRequests = () => {
  const user = readStored("user");
  const group = readStored("group");
  const userId = String(user?._id ?? "");
  const leavePolicyId =
    group?.leavePolicy?._id || group?.leavePolicy || user?.payrollGroupId?.policiesSnapshot?.leavePolicy?._id || "";

  const leave = useGetMyLeaveRequestsQuery(all, fresh);
  const overtime = useGetMyOvertimeRequestsQuery(all, fresh);
  const advance = useGetMyAdvanceRequestsQuery(all, fresh);
  const leaveApprovals = useGetApprovalRequestsQuery(all, fresh);
  const overtimeApprovals = useGetMyApprovalOvertimeRequestsQuery(all, fresh);
  const advanceApprovals = useGetMyApprovalRequestsQuery(all, fresh);

  const { data: leaveTypes } = useGetAllLeavesQuery(
    { page: 1, limit: 100, policyId: leavePolicyId },
    { skip: !leavePolicyId },
  );
  const { data: leaveLogs } = useGetMyLeaveLogsQuery({ page: 1, limit: 200 }, fresh);

  const mine = useMemo(
    () =>
      [
        ...(leave.data?.data ?? []).map((raw: any) => toItem("leave", raw, userId)),
        ...(overtime.data?.data ?? []).map((raw: any) => toItem("overtime", raw, userId)),
        ...(advance.data?.data ?? []).map((raw: any) => toItem("advance", raw, userId)),
      ].sort(newestFirst),
    [leave.data, overtime.data, advance.data, userId],
  );

  const approvals = useMemo(
    () =>
      [
        ...(leaveApprovals.data?.data ?? []).map((raw: any) => toItem("leave", raw, userId)),
        ...(overtimeApprovals.data?.data ?? []).map((raw: any) => toItem("overtime", raw, userId)),
        ...(advanceApprovals.data?.data ?? []).map((raw: any) => toItem("advance", raw, userId)),
      ].sort((a, b) => Number(b.canAct) - Number(a.canAct) || newestFirst(a, b)),
    [leaveApprovals.data, overtimeApprovals.data, advanceApprovals.data, userId],
  );

  const balances = useMemo(
    () => (leaveTypes?.data && leaveLogs?.data ? calculateLeaveBalances(leaveTypes.data, leaveLogs.data) : []),
    [leaveTypes, leaveLogs],
  );

  const [changeLeave, leaveState] = useChangeLeaveRequestStatusMutation();
  const [changeOvertime, overtimeState] = useChangeOvertimeRequestStatusMutation();
  const [changeAdvance, advanceState] = useHandleAdvanceStatusMutation();

  const answer = (item: RequestItem, action: "approve" | "reject", reason?: string) =>
    item.kind === "leave"
      ? changeLeave({ id: item.id, action, reason }).unwrap()
      : item.kind === "overtime"
        ? changeOvertime({ id: item.id, action, reason }).unwrap()
        : changeAdvance({ id: item.id, action, rejectionReason: reason }).unwrap();

  return {
    mine,
    approvals,
    balances,
    isLoading: leave.isLoading || overtime.isLoading || advance.isLoading,
    approvalsLoading: leaveApprovals.isLoading || overtimeApprovals.isLoading || advanceApprovals.isLoading,
    answer,
    answering: leaveState.isLoading || overtimeState.isLoading || advanceState.isLoading,
  };
};
